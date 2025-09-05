import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../enviroments/enviroment';
import { OrderDto } from '../core/dto';
import { OrderResponse } from '../core/response';


@Injectable({ providedIn: 'root' })
export class OrderService {
  private base = `${environment.apiBase}/order`;

  constructor(private http: HttpClient) {}

  create(dto: OrderDto): Observable<OrderResponse> {
    return this.http.post<OrderResponse>(`${this.base}/public/create`, dto);
  }
}
