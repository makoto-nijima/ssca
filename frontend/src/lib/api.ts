export async function gqlRequest<T = any>(query: string, variables?: Record<string, any>): Promise<T> {
  const res = await fetch('/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json();
  if (json.errors && json.errors.length > 0) {
    throw new Error(json.errors[0].message);
  }
  return json.data as T;
}

export async function uploadFilesApi(files: File[], learnTemplate = false) {
  const form = new FormData();
  form.append('learn_template', learnTemplate ? 'true' : 'false');
  for (const f of files) {
    form.append('file', f, f.name);
  }
  const res = await fetch('/api/upload', { method: 'POST', body: form });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function sendChatApi(payload: {
  conversation_id?: string | null;
  prompt: string;
  region_context?: any;
  artifact_id?: string;
}) {
  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function generateArtifactApi(payload: {
  conversation_id?: string | null;
  template_id?: string;
  title?: string;
}) {
  const res = await fetch('/api/artifacts/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function verifyArtifactApi(
  artifactId: string,
  officerName: string,
  notes?: string,
  actorUserId?: string,
) {
  const res = await fetch(`/api/artifacts/${artifactId}/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ officer_name: officerName, notes, actor_user_id: actorUserId }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function discoverCountryApi(country: string) {
  const res = await fetch('/api/knowledge/discover-country', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ country }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
