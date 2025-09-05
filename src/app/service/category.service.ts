import { Injectable } from "@angular/core";
import { environment } from "../../enviroments/enviroment";
import { HttpClient } from "@angular/common/http";
import { Observable } from "rxjs";
import { BaseResponse, CategoriesResponse } from "../core/response";
import { CategoryDto } from "../core/dto";

@Injectable({ providedIn: 'root' })
export class CategoryService {
  private base = `${environment.apiBase}/category`;

  constructor(private http: HttpClient) {}

  getAllPublic(): Observable<CategoriesResponse> {
    return this.http.get<CategoriesResponse>(`${this.base}/public/getAll`);
  }

  create(dto: CategoryDto): Observable<BaseResponse> {
    return this.http.post<BaseResponse>(`${this.base}/admin/create`, dto);
  }

  update(id: number, dto: CategoryDto): Observable<BaseResponse> {
    return this.http.put<BaseResponse>(`${this.base}/admin/update/${id}`, dto);
  }

  delete(id: number): Observable<BaseResponse> {
    return this.http.delete<BaseResponse>(`${this.base}/admin/delete/${id}`);
  }
}