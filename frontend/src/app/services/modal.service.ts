import { Injectable, signal } from '@angular/core';

export interface ModalState {
  type: 'alert' | 'confirm';
  title: string;
  message: string;
  alertType?: 'success' | 'error' | 'info';
  confirmType?: 'danger' | 'warning' | 'info';
  resolve?: (value: boolean) => void;
}

@Injectable({
  providedIn: 'root'
})
export class ModalService {
  modalState = signal<ModalState | null>(null);

  showNotification(title: string, message: string, alertType: 'success' | 'error' | 'info' = 'info') {
    this.modalState.set({
      type: 'alert',
      title,
      message,
      alertType
    });

    if (alertType === 'success' || alertType === 'info') {
      setTimeout(() => {
        const current = this.modalState();
        if (current && current.type === 'alert' && current.message === message) {
          this.modalState.set(null);
        }
      }, 4000);
    }
  }

  confirm(title: string, message: string, confirmType: 'danger' | 'warning' | 'info' = 'danger'): Promise<boolean> {
    return new Promise<boolean>((resolve) => {
      this.modalState.set({
        type: 'confirm',
        title,
        message,
        confirmType,
        resolve
      });
    });
  }

  closeModal(result: boolean = false) {
    const current = this.modalState();
    if (current && current.type === 'confirm' && current.resolve) {
      current.resolve(result);
    }
    this.modalState.set(null);
  }
}
