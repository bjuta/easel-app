import { FastifyInstance } from "fastify";
import { z } from "zod";
import { getDbClient } from "../../db/client.js";
import { listFailure, listSuccess, singleFailure, singleSuccess } from "../../utils/api-response.js";

const listQuerySchema = z.object({
  status: z.string().optional().default("active"),
  search: z.string().optional(),
  limit: z.coerce.number().int().positive().max(100).optional().default(50),
  offset: z.coerce.number().int().min(0).optional().default(0),
});

const keyParamSchema = z.object({ key: z.string().min(1) });

type AuthRequest = {
  user?: { userId: string } | null;
};

function requireAuth(req: AuthRequest, reply: { code: (n: number) => void }) {
  if (!req.user?.userId) {
    reply.code(401);
    return false;
  }
  return true;
}

function mapSchoolRow(row: Record<string, unknown>) {
  return {
    id: row.id,
    key: row.key,
    name: row.name,
    axis: row.axis,
    status: row.status,
    originSummary: row.origin_summary,
    periodSummary: row.period_summary,
    geographySummary: row.geography_summary,
    principles: row.principles_json ?? [],
    antiRules: row.anti_rules_json ?? [],
    atomWeights: row.atom_weights_json ?? {},
    lineage: row.lineage_json ?? {},
    sourceDocumentVersion: row.source_document_version,
    sourceFile: row.source_file,
    metadata: row.metadata ?? {},
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapAtomWeightRow(row: Record<string, unknown>) {
  return {
    id: row.id,
    referenceSchoolKey: row.reference_school_key,
    atomAxis: row.atom_axis,
    atomValue: row.atom_value,
    weight: row.weight,
    note: row.note,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function registerDesignSchoolRoutes(app: FastifyInstance): Promise<void> {
  app.get("/v1/design-schools", async (req, reply) => {
    if (!requireAuth(req, reply)) return listFailure(reply, "Authentication required.", 401);

    const q = listQuerySchema.safeParse(req.query);
    if (!q.success) return listFailure(reply, q.error.message, 400);

    const db = getDbClient();
    if (!db) return listFailure(reply, "Database is not configured.", 503);

    const where: string[] = [];
    const args: unknown[] = [];

    if (q.data.status && q.data.status !== "all") {
      args.push(q.data.status);
      where.push(`status = $${args.length}`);
    }

    if (q.data.search) {
      args.push(`%${q.data.search}%`);
      where.push(`(name ilike $${args.length} or key ilike $${args.length} or origin_summary ilike $${args.length})`);
    }

    const whereSql = where.length ? `where ${where.join(" and ")}` : "";
    const countResult = await db.query(
      `select count(*)::int as count from art_direction_reference_schools ${whereSql}`,
      args,
    );

    const listArgs = [...args, q.data.limit, q.data.offset];
    const rows = await db.query(
      `select * from art_direction_reference_schools ${whereSql} order by name asc limit $${args.length + 1} offset $${args.length + 2}`,
      listArgs,
    );

    return listSuccess(reply, rows.rows.map(mapSchoolRow), countResult.rows[0]?.count ?? 0);
  });

  app.get("/v1/design-schools/:key", async (req, reply) => {
    if (!requireAuth(req, reply)) return singleFailure(reply, "Authentication required.", 401);

    const p = keyParamSchema.safeParse(req.params);
    if (!p.success) return singleFailure(reply, p.error.message, 400);

    const db = getDbClient();
    if (!db) return singleFailure(reply, "Database is not configured.", 503);

    const row = await db.query("select * from art_direction_reference_schools where key = $1", [p.data.key]);
    if (!row.rowCount) return singleFailure(reply, "Design school not found.", 404);

    const weights = await db.query(
      "select * from art_direction_school_atom_weights where reference_school_key = $1 order by atom_axis asc, atom_value asc",
      [p.data.key],
    );

    return singleSuccess(reply, {
      ...mapSchoolRow(row.rows[0]),
      normalizedAtomWeights: weights.rows.map(mapAtomWeightRow),
    });
  });

  app.get("/v1/design-schools/:key/atom-weights", async (req, reply) => {
    if (!requireAuth(req, reply)) return listFailure(reply, "Authentication required.", 401);

    const p = keyParamSchema.safeParse(req.params);
    if (!p.success) return listFailure(reply, p.error.message, 400);

    const db = getDbClient();
    if (!db) return listFailure(reply, "Database is not configured.", 503);

    const weights = await db.query(
      "select * from art_direction_school_atom_weights where reference_school_key = $1 order by atom_axis asc, atom_value asc",
      [p.data.key],
    );

    return listSuccess(reply, weights.rows.map(mapAtomWeightRow), weights.rowCount ?? weights.rows.length);
  });
}
