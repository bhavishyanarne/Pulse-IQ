export async function fetchReadings() {
    const res = await fetch('/api/readings');
    if (!res.ok) {
        throw new Error(`Failed to fetch readings (${res.status})`);
    }
    const data = (await res.json());
    return data.readings;
}
export async function createReadingApi(input) {
    const res = await fetch('/api/readings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
    });
    if (!res.ok) {
        const err = (await res.json().catch(() => ({})));
        throw new Error(err.error || `Failed to save reading (${res.status})`);
    }
    const data = (await res.json());
    return data.reading;
}
export async function deleteReadingApi(id) {
    const res = await fetch(`/api/readings/${encodeURIComponent(id)}`, {
        method: 'DELETE',
    });
    if (!res.ok) {
        throw new Error(`Failed to delete reading (${res.status})`);
    }
}
export async function fetchSourceTree() {
    const res = await fetch('/api/source-tree');
    if (!res.ok) {
        throw new Error(`Failed to load source tree (${res.status})`);
    }
    return (await res.json());
}
export async function downloadArchiveBlob(options) {
    const params = new URLSearchParams();
    if (options?.includeAssets !== undefined) {
        params.set('includeAssets', String(options.includeAssets));
    }
    if (options?.paths && options.paths.length > 0) {
        params.set('paths', options.paths.join(','));
    }
    const query = params.toString();
    const res = await fetch(`/api/download-zip${query ? `?${query}` : ''}`);
    if (!res.ok) {
        throw new Error(`Failed to package archive (${res.status})`);
    }
    return await res.blob();
}
