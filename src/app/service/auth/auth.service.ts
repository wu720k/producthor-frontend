import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { TokenService } from './token.service';
import { tap } from 'rxjs/operators';
import { Observable } from 'rxjs';
import { environment } from '../../../enviroments/enviroment';
import { AuthenticationDto } from '../../core/dto';
import { BaseResponse, LoginResponse } from '../../core/response';

@Injectable({ providedIn: 'root' })
export class AuthService {
    private base = `${environment.apiBase}/auth`;

    constructor(private http: HttpClient, private token: TokenService) { }

    register(dto: AuthenticationDto): Observable<BaseResponse> {
        return this.http.post<BaseResponse>(`${this.base}/public/register`, dto);
    }

    login(dto: AuthenticationDto): Observable<LoginResponse> {
        return this.http.post<LoginResponse>(`${this.base}/public/login`, dto)
            .pipe(tap(res => {
                if (res.baseResponse?.code === 'OK' && res.token) {
                    this.token.set(res.token, !!res.isAdmin);
                }
            }));
    }
}