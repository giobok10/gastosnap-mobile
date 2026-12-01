import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { API_CONFIG } from './api.config';

export interface GastoItem {
  id: number;
  descripcion: string;
  monto: number;
  categoria: string;
  fecha: string;
  nota?: string | null;
  fotoUrl?: string | null;
}

export interface GastosListResponse {
  gastos: GastoItem[];
  totalAcumulado: number;
}

export interface CrearGastoPayload {
  descripcion: string;
  monto: number;
  categoria: string;
  fecha: string;
  nota?: string;
  fotoBlob?: Blob | null;
  fotoFileName?: string;
}

@Injectable({ providedIn: 'root' })
export class GastosService {
  private http = inject(HttpClient);

  listar(categoria?: string) {
    let params = new HttpParams();
    if (categoria && categoria !== 'Todas') {
      params = params.set('categoria', categoria);
    }
    return this.http.get<GastosListResponse>(`${API_CONFIG.baseUrl}/gastos`, { params });
  }

  crear(payload: CrearGastoPayload) {
    const formData = new FormData();
    formData.append('descripcion', payload.descripcion.trim());
    formData.append('monto', String(payload.monto));
    formData.append('categoria', payload.categoria);
    formData.append('fecha', payload.fecha);
    if (payload.nota && payload.nota.trim().length > 0) {
      formData.append('nota', payload.nota.trim());
    }
    if (payload.fotoBlob) {
      formData.append('foto', payload.fotoBlob, payload.fotoFileName || 'recibo.jpg');
    }

    return this.http.post<GastoItem>(`${API_CONFIG.baseUrl}/gastos`, formData);
  }

  eliminar(id: number) {
    return this.http.delete<void>(`${API_CONFIG.baseUrl}/gastos/${id}`);
  }
}
