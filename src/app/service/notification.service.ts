import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  success(message: string) {
    this.alert(message);
  }
  info(message: string) {
    this.alert(message);
  }
  error(message: string) {
    this.alert(message);
  }

  private alert(message: string) {
    window.alert(message);
  }
}
