import type { DataProvider, RaRecord } from 'react-admin';
import { fetchUtils } from 'react-admin';
import { getCsrfToken, refreshAuthSession } from '../api';

/**
 * Authenticated HTTP client for React-Admin:
 * - Always sends HttpOnly JWT cookies (`credentials: 'include'`)
 * - Automatically attaches Double-Submit `X-CSRF-Token` header on mutations
 * - Automatically rotates expired Access JWT via `/api/auth/refresh` on 401 and retries once
 */
export async function adminHttpClient(
  url: string,
  options: fetchUtils.Options = {}
) {
  const buildOptions = (): fetchUtils.Options => {
    const headers = new Headers(
      options.headers || { Accept: 'application/json' }
    );
    const method = (options.method || 'GET').toUpperCase();
    if (method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS') {
      const csrf = getCsrfToken();
      if (csrf) headers.set('X-CSRF-Token', csrf);
      if (!headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
    }
    return {
      ...options,
      credentials: 'include',
      headers,
    };
  };

  try {
    return await fetchUtils.fetchJson(url, buildOptions());
  } catch (err: unknown) {
    const status = (err as { status?: number })?.status;
    if (status === 401) {
      const refreshed = await refreshAuthSession();
      if (refreshed) {
        return fetchUtils.fetchJson(url, buildOptions());
      }
    }
    throw err;
  }
}

type AnyRec = Record<string, unknown>;
type Rec = RaRecord & AnyRec;
type GetListP = Parameters<DataProvider['getList']>[1];
type GetOneP = Parameters<DataProvider['getOne']>[1];
type GetManyP = Parameters<DataProvider['getMany']>[1];
type UpdateP = Parameters<DataProvider['update']>[1];
type CreateP = Parameters<DataProvider['create']>[1];
type DeleteP = Parameters<DataProvider['delete']>[1];
type DeleteManyP = Parameters<DataProvider['deleteMany']>[1];
type UpdateManyP = Parameters<DataProvider['updateMany']>[1];

export const categoryNames: Record<string, string> = {
  theatre: 'Театр',
  family: 'Семья',
  walk: 'Прогулка',
  museum: 'Музей',
  park: 'Парк',
  restaurant: 'Кафе/Ресторан',
  other: 'Другое',
};

export const statusNames: Record<string, string> = {
  pending: 'На проверке',
  approved: 'Одобрена',
  rejected: 'Отклонена',
};

export function normalizePlace(raw: AnyRec): AnyRec {
  const p = { ...raw };
  if (p.coords && !p.lat) {
    p.lat = (p.coords as number[])[0];
    p.lon = (p.coords as number[])[1];
  }
  if (p.short_title !== undefined && p.shortTitle === undefined) p.shortTitle = p.short_title;
  if (p.created_at !== undefined && p.createdAt === undefined) p.createdAt = p.created_at;
  if (p.userId === undefined && p.user_id !== undefined) {
    p.userId = p.user_id;
    p.userName = p.authorName;
  }
  if (p.isPublic === undefined && p.is_public !== undefined) p.isPublic = p.is_public === 1;
  // Populate flat description fields for PlaceEdit SimpleForm
  const todayObj = p.today as { desc?: string } | undefined;
  const historyObj = p.history as { desc?: string } | undefined;
  if (p.descriptionToday === undefined) {
    p.descriptionToday = todayObj?.desc ?? p.description_today ?? '';
  }
  if (p.descriptionHistory === undefined) {
    p.descriptionHistory = historyObj?.desc ?? p.description_history ?? '';
  }
  return p;
}

function toPayload(data: AnyRec): AnyRec {
  const payload: AnyRec = {
    title: data.title,
    shortTitle: data.shortTitle ?? data.short_title,
    address: data.address,
    lat: Number(data.lat),
    lon: Number(data.lon),
    category: data.category,
    descriptionToday: data.descriptionToday ?? '',
    descriptionHistory: data.descriptionHistory ?? '',
    isPublic: !!data.isPublic,
  };
  if (data.status !== undefined) payload.status = data.status;
  if (data.rejectReason !== undefined) payload.rejectReason = data.rejectReason;
  if (data.imageToday !== undefined) payload.imageToday = data.imageToday;
  if (data.imageHistory !== undefined) payload.imageHistory = data.imageHistory;
  return payload;
}

function filterParams(filter: AnyRec = {}): URLSearchParams {
  const q = new URLSearchParams();
  const parts: string[] = [];
  if (filter.search) parts.push(String(filter.search));
  if (filter.title) parts.push(String(filter.title));
  if (filter.address) parts.push(String(filter.address));
  if (filter.userEmail) parts.push(String(filter.userEmail));
  if (parts.length) q.set('search', parts.join(' '));
  if (filter.category) q.set('category', String(filter.category));
  if (filter.status) q.set('status', String(filter.status));
  if (filter.role) q.set('role', String(filter.role));
  if (filter.isPublic !== undefined && filter.isPublic !== null && filter.isPublic !== '') {
    q.set('isPublic', String(filter.isPublic));
  }
  return q;
}

function placeId(id: string | number): string {
  const s = String(id);
  return s.startsWith('user-') ? s : `user-${s}`;
}

const impl = {
  getList: async (resource: string, params: GetListP) => {
    const { page = 1, perPage = 25 } = params.pagination || {};
    const { field, order } = params.sort || {};
    const query = filterParams(params.filter);

    if (resource === 'moderator/queue') {
      const { json } = await adminHttpClient('/api/moderator/queue');
      const all = ((Array.isArray(json) ? json : []) as AnyRec[]).map(
        normalizePlace as (r: AnyRec) => Rec
      );
      const start = (page - 1) * perPage;
      return { data: all.slice(start, start + perPage) as Rec[], total: all.length };
    }

    query.append('page', String(page));
    query.append('perPage', String(perPage));
    if (field && order) query.append('sort', `${field}:${order}`);

    const { json } = await adminHttpClient(`/api/${resource}?${query.toString()}`);
    const rows: AnyRec[] = Array.isArray(json) ? json : json.data || [];
    const data = (resource.startsWith('moderator/') ? rows.map(normalizePlace) : rows) as Rec[];
    return { data, total: json.total ?? data.length };
  },

  getOne: async (resource: string, params: GetOneP) => {
    const id = resource.startsWith('moderator/') ? placeId(params.id) : params.id;
    const { json } = await adminHttpClient(`/api/${resource}/${id}`);
    return { data: (resource.startsWith('moderator/') ? normalizePlace(json) : json) as Rec };
  },

  getMany: async (resource: string, params: GetManyP) => {
    const { json } = await adminHttpClient(`/api/${resource}?ids=${params.ids.join(',')}`);
    const rows: AnyRec[] = Array.isArray(json) ? json : json.data || [];
    return { data: rows as Rec[] };
  },

  getManyReference: async () => ({ data: [] as never[], total: 0 }),

  update: async (resource: string, params: UpdateP) => {
    const body = resource.startsWith('moderator/') ? toPayload(params.data) : params.data;
    const id = resource.startsWith('moderator/') ? placeId(params.id) : params.id;
    const { json } = await adminHttpClient(`/api/${resource}/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    });
    const record = json.place || json.data || json;
    return { data: (resource.startsWith('moderator/') ? normalizePlace(record) : record) as Rec };
  },

  updateMany: async (resource: string, params: UpdateManyP) => {
    const results = await Promise.all(
      params.ids.map((id: string | number) =>
        adminHttpClient(`/api/${resource}/${placeId(id)}`, {
          method: 'PUT',
          body: JSON.stringify(toPayload(params.data)),
        }).then(({ json }) => normalizePlace(json.place || json) as Rec)
      )
    );
    return { data: results.map((r) => r.id) as (string | number)[] };
  },

  create: async (resource: string, params: CreateP) => {
    const { json } = await adminHttpClient(`/api/${resource}`, {
      method: 'POST',
      body: JSON.stringify(params.data),
    });
    return { data: (json.data || json.place || json) as Rec };
  },

  delete: async (resource: string, params: DeleteP) => {
    const id = resource.startsWith('moderator/') ? placeId(params.id) : params.id;
    await adminHttpClient(`/api/${resource}/${id}`, { method: 'DELETE' });
    return { data: { id: params.id } as unknown as RaRecord };
  },

  deleteMany: async (resource: string, params: DeleteManyP) => {
    await Promise.all(
      params.ids.map((id: string | number) => {
        const resolved = resource.startsWith('moderator/') ? placeId(id) : id;
        return adminHttpClient(`/api/${resource}/${resolved}`, { method: 'DELETE' });
      })
    );
    return { data: params.ids };
  },
};

export const dataProvider = impl as unknown as DataProvider;
