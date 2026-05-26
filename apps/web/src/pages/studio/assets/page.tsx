import { useEffect, useMemo, useState } from 'react';
import { BrandConfigProvider, useBrandConfig } from '@/contexts/BrandConfigContext';
import { mediaApi, type MediaAsset } from '@/lib/mediaApi';
import { organizationApi } from '@/lib/organizationApi';
import { SafeMediaPreview } from '@/components/media/SafeMediaPreview';

function AssetsSurface() {
  const { organizationId, organizations, setActiveOrganization, refreshOrgs } = useBrandConfig();
  const [items, setItems] = useState<MediaAsset[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<MediaAsset | null>(null);
  const [newOrg, setNewOrg] = useState('');

  const load = async () => {
    if (!organizationId) return;
    setLoading(true);
    try {
      const res = await mediaApi.list({ organization_id: organizationId, status: 'active', search: query || undefined });
      setItems(res.items || []);
    } finally { setLoading(false); }
  };

  useEffect(() => { void load(); }, [organizationId, query]);

  const onUpload: React.ChangeEventHandler<HTMLInputElement> = async (e) => {
    const f = e.target.files?.[0];
    if (!f || !organizationId) return;
    setUploading(true);
    try {
      await mediaApi.upload(f, { organization_id: organizationId, asset_type: 'image', source_type: 'upload' });
      await load();
    } finally { setUploading(false); }
  };

  const onCreateOrg = async () => {
    if (!newOrg.trim()) return;
    const { organization } = await organizationApi.create({ name: newOrg.trim() });
    await refreshOrgs();
    setActiveOrganization(organization.id);
    setNewOrg('');
  };

  const hasOrgs = organizations.length > 0;
  const filtered = useMemo(() => items, [items]);

  return <div className="p-6 space-y-4">
    <h1 className="text-2xl font-semibold">Assets Library</h1>
    {!hasOrgs && <div className='border rounded p-4'>Create your first organization to start using Easel.</div>}
    <div className='flex gap-2 items-center'>
      <input className='border rounded px-2 py-1' placeholder='Create organization' value={newOrg} onChange={(e)=>setNewOrg(e.target.value)} />
      <button className='border rounded px-3 py-1' onClick={onCreateOrg}>Create</button>
      <select className='border rounded px-2 py-1' value={organizationId || ''} onChange={(e)=>setActiveOrganization(e.target.value)}>
        <option value='' disabled>Select org</option>
        {organizations.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
      </select>
      <input className='border rounded px-2 py-1' placeholder='Search' value={query} onChange={(e)=>setQuery(e.target.value)} />
      <input type='file' accept='image/png,image/jpeg,image/webp' onChange={onUpload} />
      {uploading && <span>Uploading…</span>}
    </div>
    {loading ? <div>Loading…</div> : (
      <div className='grid grid-cols-2 md:grid-cols-4 gap-4'>
        {filtered.map(a => <button key={a.id} className='text-left border rounded p-2' onClick={()=>setSelected(a)}>
          <div className='h-28 bg-gray-50'><SafeMediaPreview src={a.thumbnail_url || a.public_url} alt={a.file_name} className='w-full h-full object-cover' /></div>
          <div className='text-xs mt-1 truncate'>{a.file_name}</div>
        </button>)}
      </div>
    )}
    {selected && <div className='border rounded p-3'>
      <h2 className='font-medium'>{selected.file_name}</h2>
      <div className='h-48 max-w-md'><SafeMediaPreview src={selected.preview_url || selected.public_url} alt={selected.file_name} className='w-full h-full object-contain' /></div>
      <div className='flex gap-2 mt-2'>
        <button className='border rounded px-2 py-1' onClick={async()=>{ await mediaApi.archive(selected.id); setSelected(null); await load(); }}>Archive</button>
        <button className='border rounded px-2 py-1' onClick={async()=>{ await mediaApi.delete(selected.id); setSelected(null); await load(); }}>Delete</button>
      </div>
    </div>}
  </div>;
}

export default function StudioAssetsPage() { return <BrandConfigProvider><AssetsSurface /></BrandConfigProvider>; }
