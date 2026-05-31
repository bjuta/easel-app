import JSZip from 'jszip';
import { createHash } from 'node:crypto';

// ─── Types ───────────────────────────────────────────────────

export type ValidationSeverity = 'blocking_error' | 'warning' | 'info';

export interface ValidationIssue {
  severity: ValidationSeverity;
  code: string;
  message: string;
  path?: string;
}

export interface ValidationResult {
  valid: boolean;
  issues: ValidationIssue[];
  manifest: Record<string, unknown> | null;
  counts: {
    referenceSchools: number;
    surfaceSystems: number;
    taxonomies: number;
    specimens: number;
    examples: number;
    assetReferences: number;
  };
  missingSections: string[];
  invalidJsonFiles: string[];
  unsupportedExtensions: string[];
  missingRightsItems: string[];
  fileList: string[];
  checksum: string;
  fileSizeBytes: number;
  originalFilename: string;
}

// ─── Constants ─────────────────────────────────────────────

const MAX_ZIP_SIZE_BYTES = 50 * 1024 * 1024; // 50MB

const REQUIRED_ROOT_FILES = ['manifest.json', 'README.md'];

const REQUIRED_FOLDERS = [
  'constitution/',
  'taxonomies/',
  'reference_schools/',
  'surface_systems/',
  'brand_system_schema/',
  'specimens/',
  'examples/',
];

const REQUIRED_MANIFEST_FIELDS = [
  'pack_id',
  'pack_version',
  'created_at',
  'author',
  'intended_app',
  'minimum_importer_version',
  'content_types',
  'canonical_language',
  'source_policy',
];

const FORBIDDEN_EXTENSIONS = ['.js', '.sh', '.php', '.exe', '.bat', '.cmd', '.vbs', '.ps1', '.scr', '.com'];

const ALLOWED_EXTENSIONS = [
  '.json', '.md', '.txt', '.csv', '.yaml', '.yml', '.jpg', '.jpeg', '.png', '.gif', '.svg', '.webp', '.pdf', '.woff', '.woff2', '.ttf', '.otf',
];

// ─── Public API ────────────────────────────────────────────

export async function validateResearchPack(
  buffer: Buffer,
  originalFilename: string
): Promise<ValidationResult> {
  const issues: ValidationIssue[] = [];
  let zip: JSZip | null = null;

  // 1. Size check
  if (buffer.length > MAX_ZIP_SIZE_BYTES) {
    issues.push({
      severity: 'blocking_error',
      code: 'ZIP_TOO_LARGE',
      message: `ZIP exceeds maximum size of ${MAX_ZIP_SIZE_BYTES / 1024 / 1024}MB`,
    });
  }

  // 2. Parse ZIP
  try {
    zip = await JSZip.loadAsync(buffer);
  } catch {
    issues.push({
      severity: 'blocking_error',
      code: 'INVALID_ZIP',
      message: 'File is not a valid ZIP archive',
    });
    return makeResult(false, issues, null, buffer, originalFilename);
  }

  const fileList = Object.keys(zip.files);

  // 3. File safety checks
  for (const filePath of fileList) {
    const normalized = filePath.replace(/\\/g, '/');

    // Path traversal check
    if (normalized.includes('..') || normalized.startsWith('/')) {
      issues.push({
        severity: 'blocking_error',
        code: 'PATH_TRAVERSAL',
        message: `Path traversal detected: ${filePath}`,
        path: filePath,
      });
    }

    // Forbidden extension check
    const ext = getExtension(filePath).toLowerCase();
    if (FORBIDDEN_EXTENSIONS.includes(ext)) {
      issues.push({
        severity: 'blocking_error',
        code: 'FORBIDDEN_FILE_TYPE',
        message: `Forbidden file type: ${ext} in ${filePath}`,
        path: filePath,
      });
    }

    // Unsupported extension check (only for non-directories)
    if (!zip.files[filePath].dir && ext && !ALLOWED_EXTENSIONS.includes(ext)) {
      issues.push({
        severity: 'warning',
        code: 'UNSUPPORTED_EXTENSION',
        message: `Unsupported file extension: ${ext} in ${filePath}`,
        path: filePath,
      });
    }
  }

  // 4. Required root files
  const missingRootFiles = REQUIRED_ROOT_FILES.filter(
    (f) => !fileList.some((p) => p === f || p.endsWith('/' + f))
  );
  if (missingRootFiles.length > 0) {
    issues.push({
      severity: 'blocking_error',
      code: 'MISSING_ROOT_FILES',
      message: `Missing required root files: ${missingRootFiles.join(', ')}`,
    });
  }

  // 5. Required folders
  const missingFolders = REQUIRED_FOLDERS.filter(
    (f) => !fileList.some((p) => p.startsWith(f))
  );
  if (missingFolders.length > 0) {
    issues.push({
      severity: 'warning',
      code: 'MISSING_OPTIONAL_FOLDERS',
      message: `Missing recommended folders: ${missingFolders.map((f) => f.replace('/', '')).join(', ')}`,
    });
  }

  // 6. Parse manifest
  let manifest: Record<string, unknown> | null = null;
  const manifestFile = fileList.find((p) => p === 'manifest.json' || p.endsWith('/manifest.json'));
  if (manifestFile) {
    try {
      const content = await zip.file(manifestFile)!.async('text');
      manifest = JSON.parse(content) as Record<string, unknown>;

      // Validate required fields
      const missingFields = REQUIRED_MANIFEST_FIELDS.filter(
        (f) => manifest![f] === undefined || manifest![f] === null
      );
      if (missingFields.length > 0) {
        issues.push({
          severity: 'warning',
          code: 'MISSING_MANIFEST_FIELDS',
          message: `Manifest missing required fields: ${missingFields.join(', ')}`,
          path: manifestFile,
        });
      }
    } catch {
      issues.push({
        severity: 'blocking_error',
        code: 'INVALID_MANIFEST_JSON',
        message: `manifest.json is not valid JSON`,
        path: manifestFile,
      });
    }
  } else {
    issues.push({
      severity: 'blocking_error',
      code: 'MANIFEST_NOT_FOUND',
      message: 'manifest.json not found in archive',
    });
  }

  // 7. Count files in each section
  const counts = {
    referenceSchools: countFilesInFolder(fileList, 'reference_schools/'),
    surfaceSystems: countFilesInFolder(fileList, 'surface_systems/'),
    taxonomies: countFilesInFolder(fileList, 'taxonomies/'),
    specimens: countFilesInFolder(fileList, 'specimens/'),
    examples: countFilesInFolder(fileList, 'examples/'),
    assetReferences: countFilesInFolder(fileList, 'assets/'),
  };

  if (counts.referenceSchools === 0) {
    issues.push({
      severity: 'warning',
      code: 'EMPTY_REFERENCE_SCHOOLS',
      message: 'No files found in reference_schools/',
    });
  }
  if (counts.surfaceSystems === 0) {
    issues.push({
      severity: 'warning',
      code: 'EMPTY_SURFACE_SYSTEMS',
      message: 'No files found in surface_systems/',
    });
  }
  if (counts.specimens === 0) {
    issues.push({
      severity: 'warning',
      code: 'EMPTY_SPECIMENS',
      message: 'No files found in specimens/',
    });
  }

  // 8. Validate JSON files
  const invalidJsonFiles: string[] = [];
  const jsonFiles = fileList.filter((p) => p.endsWith('.json') && !zip.files[p].dir);
  for (const jsonPath of jsonFiles) {
    try {
      const content = await zip.file(jsonPath)!.async('text');
      JSON.parse(content);
    } catch {
      invalidJsonFiles.push(jsonPath);
      issues.push({
        severity: 'warning',
        code: 'INVALID_JSON',
        message: `Invalid JSON: ${jsonPath}`,
        path: jsonPath,
      });
    }
  }

  // 9. Check for missing rights/licensing
  const missingRightsItems: string[] = [];
  const rightsFiles = fileList.filter((p) => p.toLowerCase().includes('rights') || p.toLowerCase().includes('license'));
  if (rightsFiles.length === 0) {
    issues.push({
      severity: 'warning',
      code: 'MISSING_RIGHTS_FILE',
      message: 'No rights or licensing file found in archive',
    });
  }

  // Check specimens for missing rights metadata
  const specimenFiles = fileList.filter(
    (p) => p.startsWith('specimens/') && p.endsWith('.json') && !zip.files[p].dir
  );
  for (const specimenPath of specimenFiles) {
    try {
      const content = await zip.file(specimenPath)!.async('text');
      const specimen = JSON.parse(content) as Record<string, unknown>;
      if (!specimen.rights || !specimen.license) {
        missingRightsItems.push(specimenPath);
      }
    } catch {
      // Already caught by invalidJsonFiles
    }
  }
  if (missingRightsItems.length > 0) {
    issues.push({
      severity: 'warning',
      code: 'SPECIMENS_MISSING_RIGHTS',
      message: `${missingRightsItems.length} specimens missing rights/licensing metadata`,
      path: missingRightsItems[0],
    });
  }

  // 10. Overall validity
  const blockingErrors = issues.filter((i) => i.severity === 'blocking_error');
  const valid = blockingErrors.length === 0;

  const missingSections = missingFolders.map((f) => f.replace('/', ''));
  const unsupportedExtensions = [...new Set(
    fileList
      .map((p) => getExtension(p).toLowerCase())
      .filter((ext) => ext && !ALLOWED_EXTENSIONS.includes(ext) && !FORBIDDEN_EXTENSIONS.includes(ext))
  )];

  return makeResult(
    valid,
    issues,
    manifest,
    buffer,
    originalFilename,
    counts,
    missingSections,
    invalidJsonFiles,
    unsupportedExtensions,
    missingRightsItems,
    fileList
  );
}

// ─── Helpers ───────────────────────────────────────────────

function getExtension(filePath: string): string {
  const lastDot = filePath.lastIndexOf('.');
  if (lastDot === -1 || lastDot === 0) return '';
  return filePath.slice(lastDot);
}

function countFilesInFolder(fileList: string[], folderPrefix: string): number {
  return fileList.filter(
    (p) => p.startsWith(folderPrefix) && !p.endsWith('/')
  ).length;
}

function makeResult(
  valid: boolean,
  issues: ValidationIssue[],
  manifest: Record<string, unknown> | null,
  buffer: Buffer,
  originalFilename: string,
  counts?: ValidationResult['counts'],
  missingSections?: string[],
  invalidJsonFiles?: string[],
  unsupportedExtensions?: string[],
  missingRightsItems?: string[],
  fileList?: string[]
): ValidationResult {
  return {
    valid,
    issues,
    manifest,
    counts: counts ?? {
      referenceSchools: 0,
      surfaceSystems: 0,
      taxonomies: 0,
      specimens: 0,
      examples: 0,
      assetReferences: 0,
    },
    missingSections: missingSections ?? [],
    invalidJsonFiles: invalidJsonFiles ?? [],
    unsupportedExtensions: unsupportedExtensions ?? [],
    missingRightsItems: missingRightsItems ?? [],
    fileList: fileList ?? [],
    checksum: createHash('sha256').update(buffer).digest('hex'),
    fileSizeBytes: buffer.length,
    originalFilename,
  };
}