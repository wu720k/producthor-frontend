import { Injectable } from "@angular/core";
import { environment } from "../../enviroments/enviroment";
import { HttpClient, HttpParams } from "@angular/common/http";
import { BaseResponse, ProductResponse, ProductsResponse } from "../core/response";
import { Observable } from "rxjs";
import { ProductDto } from "../core/dto";

@Injectable({ providedIn: 'root' })
export class ProductService {
  private base = `${environment.apiBase}/product`;

  constructor(private http: HttpClient) {}

  getAll(): Observable<ProductsResponse> {
    return this.http.get<ProductsResponse>(`${this.base}/public/all`);
  }

  getById(id: number): Observable<ProductResponse> {
    const params = new HttpParams().set('id', id);
    return this.http.get<ProductResponse>(`${this.base}/public/get`, { params });
  }

  create(dto: ProductDto): Observable<BaseResponse> {
    return this.http.post<BaseResponse>(`${this.base}/admin/create`, dto);
  }

  update(id: number, dto: ProductDto): Observable<BaseResponse> {
    return this.http.put<BaseResponse>(`${this.base}/admin/update/${id}`, dto);
  }
}