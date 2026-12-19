import api from '../lib/api';

interface HealthResponse {
    success: boolean;
    message: string;
    timestamp: string;
}

export const checkHealth = async () => {
    const response = await api.get<HealthResponse>('/health');
    return response.data;
};