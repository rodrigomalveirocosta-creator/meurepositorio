import axios, { AxiosInstance, AxiosError } from 'axios';
import { AuthResponse, ApiResponse } from '../types';

// Configuração da API
const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000/api';

class ApiService {
  private api: AxiosInstance;
  private token: string | null = null;

  constructor() {
    this.api = axios.create({
      baseURL: API_URL,
      headers: {
        'Content-Type': 'application/json',
      },
      timeout: 10000,
    });

    // Interceptor para adicionar token nas requisições
    this.api.interceptors.request.use(
      (config) => {
        if (this.token) {
          config.headers.Authorization = `Bearer ${this.token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Interceptor para lidar com erros de autenticação
    this.api.interceptors.response.use(
      (response) => response,
      async (error: AxiosError) => {
        const originalRequest = error.config;

        // Se erro for 401 e não for tentativa de refresh
        if (error.response?.status === 401 && !originalRequest?.url?.includes('/auth/refresh')) {
          try {
            // Tentar fazer refresh do token
            const refreshToken = await this.getRefreshToken();
            if (refreshToken) {
              const response = await axios.post(`${API_URL}/auth/refresh`, {
                refreshToken,
              });

              if (response.data.success) {
                this.setToken(response.data.data.token);
                
                // Refazer a requisição original
                if (originalRequest) {
                  originalRequest.headers.Authorization = `Bearer ${this.token}`;
                  return this.api.request(originalRequest);
                }
              }
            }
          } catch (refreshError) {
            // Refresh falhou - limpar dados e redirecionar para login
            await this.logout();
          }
        }

        return Promise.reject(error);
      }
    );
  }

  /**
   * Definir token de autenticação
   */
  setToken(token: string): void {
    this.token = token;
  }

  /**
   * Obter token armazenado
   */
  getToken(): string | null {
    return this.token;
  }

  /**
   * Obter refresh token (implementação específica da plataforma)
   */
  private async getRefreshToken(): Promise<string | null> {
    // Implementação depende do armazenamento (AsyncStorage, SecureStore, etc.)
    return null;
  }

  /**
   * Limpar tokens e dados de sessão
   */
  async logout(): Promise<void> {
    this.token = null;
    try {
      await this.api.post('/auth/logout');
    } catch (error) {
      console.error('Erro ao fazer logout:', error);
    }
  }

  // ==================== AUTH ====================

  async register(data: {
    email: string;
    password: string;
    name: string;
    role: 'CLIENT' | 'COACH';
    inviteCode?: string;
  }): Promise<ApiResponse<AuthResponse['data']>> {
    const response = await this.api.post<ApiResponse<AuthResponse['data']>>(
      '/auth/register',
      data
    );
    return response.data;
  }

  async login(email: string, password: string): Promise<ApiResponse<AuthResponse['data']>> {
    const response = await this.api.post<ApiResponse<AuthResponse['data']>>('/auth/login', {
      email,
      password,
    });

    if (response.data.success && response.data.data.token) {
      this.setToken(response.data.data.token);
    }

    return response.data;
  }

  async getMe(): Promise<ApiResponse<{ user: any }>> {
    const response = await this.api.get<ApiResponse<{ user: any }>>('/auth/me');
    return response.data;
  }

  // ==================== COACHES ====================

  async getClients(params?: { search?: string; status?: 'active' | 'inactive' }) {
    const response = await this.api.get('/coaches/clients', { params });
    return response.data;
  }

  async getClientDetails(clientId: string) {
    const response = await this.api.get(`/coaches/client/${clientId}`);
    return response.data;
  }

  async getDashboard() {
    const response = await this.api.get('/coaches/dashboard');
    return response.data;
  }

  // ==================== TRAINING ====================

  async getTrainingPrograms() {
    const response = await this.api.get('/training/programs');
    return response.data;
  }

  async getTodayWorkout() {
    const response = await this.api.get('/training/today');
    return response.data;
  }

  async logExercise(data: {
    dayExerciseId: string;
    completedSets: number;
    completedReps?: number;
    weightUsed?: number;
    rpe?: number;
    notes?: string;
  }) {
    const response = await this.api.post('/training/log', data);
    return response.data;
  }

  async getTrainingHistory(params?: { startDate?: string; endDate?: string }) {
    const response = await this.api.get('/training/history', { params });
    return response.data;
  }

  // ==================== CHECK-INS ====================

  async createCheckin(data: {
    energyLevel?: number;
    sleepQuality?: number;
    weight?: number;
    mood?: string;
    notes?: string;
    photoUrls?: string[];
  }) {
    const response = await this.api.post('/checkins', data);
    return response.data;
  }

  async getMyCheckins(limit: number = 30) {
    const response = await this.api.get('/checkins/my', { params: { limit } });
    return response.data;
  }

  async getClientCheckins(clientId: string, limit: number = 30) {
    const response = await this.api.get(`/checkins/client/${clientId}`, { params: { limit } });
    return response.data;
  }

  // ==================== CHAT ====================

  async getConversations() {
    const response = await this.api.get('/chat/conversations');
    return response.data;
  }

  async getConversation(userId: string, limit: number = 50) {
    const response = await this.api.get(`/chat/conversation/${userId}`, { params: { limit } });
    return response.data;
  }

  async sendMessage(data: {
    recipientId: string;
    content: string;
    messageType?: 'text' | 'image' | 'file';
    imageUrl?: string;
    fileUrl?: string;
  }) {
    const response = await this.api.post('/chat/message', data);
    return response.data;
  }
}

// Exportar instância singleton
export const apiService = new ApiService();
export default apiService;
