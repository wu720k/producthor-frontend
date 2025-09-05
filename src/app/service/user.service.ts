import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../enviroments/enviroment';
import { User } from '../core/model';
import { UserDto } from '../core/dto';
import { BaseResponse, UserResponse } from '../core/response';


@Injectable({ providedIn: 'root' })
export class UserService {
  private base = `${environment.apiBase}/user`;

  constructor(private http: HttpClient) {}

  getMe(): Observable<UserResponse> {
    return this.http.get<UserResponse>(`${this.base}/private/get`);
  }

  update(dto: UserDto): Observable<BaseResponse> {
    return this.http.post<BaseResponse>(`${this.base}/private/update`, dto);
  }
}