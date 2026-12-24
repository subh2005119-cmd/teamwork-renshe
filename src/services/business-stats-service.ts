import { getAuthorization } from '@/utils/authorization-util';
import request from '@/utils/request';

export interface IBusinessCategory {
  id: string;
  code: string;
  name: string;
  sort_order: number;
  enabled: boolean;
  daily_quota: number;
  remark: string;
  create_time?: number;
  update_time?: number;
}

export interface IBusinessCategoryStat {
  code: string;
  name: string;
  enabled: boolean;
  daily_quota: number;
  dialog_count: number;
  today_dialog_count: number;
  dialog_ratio: number;
  qa_count: number;
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
  today_qa_count: number;
  today_tokens: number;
  qa_ratio: number;
  token_ratio: number;
}

export interface IBusinessStatsOverview {
  summary: {
    total_qa_count: number;
    total_tokens: number;
    total_dialogs: number;
    today_dialog_count: number;
    today_qa_count: number;
    today_tokens: number;
    active_category_count: number;
    top_category: {
      code: string;
      name: string;
      dialog_count?: number;
      qa_count: number;
      total_tokens: number;
    } | null;
    top_dialog_category: {
      code: string;
      name: string;
      dialog_count: number;
      qa_count: number;
      total_tokens: number;
    } | null;
  };
  by_category: IBusinessCategoryStat[];
}

export interface IBusinessTrendResponse {
  series: Array<{ code: string; name: string }>;
  points: Array<{
    date: string;
    dialogs: Record<string, number | string>;
    qa: Record<string, number | string>;
    tokens: Record<string, number | string>;
  }>;
}

export interface IQAStatRecord {
  id: string;
  dialog_id: string;
  conversation_id: string;
  user_id?: string;
  business_type: string;
  business_type_name: string;
  person_name: string;
  id_card_number: string;
  channel: 'text' | 'voice' | string;
  question: string;
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
  create_time?: number;
  create_date?: string;
}

export interface IManagedDialogItem {
  id: string;
  name: string;
  id_card_number: string;
  business_type: string;
  business_type_name: string;
  qa_count: number;
  total_tokens: number;
  last_qa_time?: number | null;
  create_time?: number;
  update_time?: number;
}

const API_BASE = '/v1/business';

export const businessStatsService = {
  async listCategories(includeDisabled = false): Promise<IBusinessCategory[]> {
    const res: any = await request.get(`${API_BASE}/categories`, {
      params: { include_disabled: includeDisabled ? 'true' : 'false' },
    });
    return res?.data?.data ?? [];
  },

  async createCategory(payload: {
    name: string;
    code?: string;
    sort_order?: number;
    enabled?: boolean;
    daily_quota?: number;
    remark?: string;
  }) {
    const res: any = await request.post(`${API_BASE}/categories`, {
      data: payload,
    });
    return res?.data;
  },

  async updateCategory(
    categoryId: string,
    payload: {
      name?: string;
      sort_order?: number;
      enabled?: boolean;
      daily_quota?: number;
      remark?: string;
    },
  ) {
    const res: any = await request.put(`${API_BASE}/categories/${categoryId}`, {
      data: payload,
    });
    return res?.data;
  },

  async deleteCategory(categoryId: string, migrateToCode?: string) {
    const res: any = await request.delete(
      `${API_BASE}/categories/${categoryId}`,
      {
        params: migrateToCode ? { migrate_to_code: migrateToCode } : undefined,
      },
    );
    return res?.data;
  },

  async getOverview(params?: {
    start_date?: string;
    end_date?: string;
  }): Promise<IBusinessStatsOverview> {
    const res: any = await request.get(`${API_BASE}/stats/overview`, {
      params,
    });
    return (
      res?.data?.data ?? {
        summary: {
          total_qa_count: 0,
          total_tokens: 0,
          total_dialogs: 0,
          today_dialog_count: 0,
          today_qa_count: 0,
          today_tokens: 0,
          active_category_count: 0,
          top_category: null,
          top_dialog_category: null,
        },
        by_category: [],
      }
    );
  },

  async getTrend(params?: {
    days?: number;
    start_date?: string;
    end_date?: string;
  }): Promise<IBusinessTrendResponse> {
    const res: any = await request.get(`${API_BASE}/stats/trend`, { params });
    return res?.data?.data ?? { series: [], points: [] };
  },

  async listRecords(params?: {
    page?: number;
    page_size?: number;
    business_type?: string;
    keywords?: string;
    channel?: string;
    start_date?: string;
    end_date?: string;
  }): Promise<{
    items: IQAStatRecord[];
    total: number;
    page: number;
    page_size: number;
  }> {
    const res: any = await request.get(`${API_BASE}/stats/records`, { params });
    return res?.data?.data ?? { items: [], total: 0, page: 1, page_size: 20 };
  },

  async listDialogs(params?: {
    page?: number;
    page_size?: number;
    business_type?: string;
    keywords?: string;
  }): Promise<{
    items: IManagedDialogItem[];
    total: number;
    page: number;
    page_size: number;
  }> {
    const res: any = await request.get(`${API_BASE}/stats/dialogs`, { params });
    return res?.data?.data ?? { items: [], total: 0, page: 1, page_size: 20 };
  },

  async updateDialogCategory(dialogId: string, businessType: string) {
    const res: any = await request.put(`${API_BASE}/stats/dialog-category`, {
      data: { dialog_id: dialogId, business_type: businessType },
    });
    return res?.data;
  },

  async deleteRecords(recordIds: string[]) {
    const res: any = await request.post(`${API_BASE}/stats/records/delete`, {
      data: { record_ids: recordIds },
    });
    return res?.data;
  },

  async deleteDialogs(dialogIds: string[]) {
    const res: any = await request.post(`${API_BASE}/stats/dialogs/delete`, {
      data: { dialog_ids: dialogIds },
    });
    return res?.data;
  },

  async exportCsv(params?: {
    start_date?: string;
    end_date?: string;
    business_type?: string;
  }) {
    const search = new URLSearchParams();
    if (params?.start_date) search.set('start_date', params.start_date);
    if (params?.end_date) search.set('end_date', params.end_date);
    if (params?.business_type)
      search.set('business_type', params.business_type);
    const qs = search.toString();
    const url = `${API_BASE}/stats/export${qs ? `?${qs}` : ''}`;

    const resp = await fetch(url, {
      method: 'GET',
      headers: {
        Authorization: getAuthorization(),
      },
    });
    if (!resp.ok) {
      throw new Error(`导出失败 (${resp.status})`);
    }
    const blob = await resp.blob();
    const downloadUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    link.download = `人社业务问答统计_${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(downloadUrl);
  },
};

export default businessStatsService;
