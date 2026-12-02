import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonItem,
  IonInput,
  IonButton,
  IonText,
  IonLoading,
  IonToast,
} from '@ionic/angular';
import { AuthService } from '../../core/auth.service';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-register',
  templateUrl: './register.page.html',
  styleUrls: ['./register.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonItem,
    IonInput,
    IonButton,
    IonText,
    IonLoading,
    IonToast,
  ],
})
export class RegisterPage {
  private auth = inject(AuthService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  nombre = '';
  email = '';
  password = '';
  confirmPassword = '';
  carneUltimos4 = '';
  isLoading = false;
  toastOpen = false;
  toastMessage = '';
  toastColor: 'success' | 'danger' = 'success';

  get passwordsMismatch(): boolean {
    return !!this.confirmPassword && this.password !== this.confirmPassword;
  }

  async onSubmit(form: NgForm): Promise<void> {
    if (form.invalid || this.passwordsMismatch) {
      form.control.markAllAsTouched();
      return;
    }

    this.isLoading = true;
    this.auth
      .registro({
        nombre: this.nombre.trim(),
        email: this.email.trim(),
        password: this.password,
        carneUltimos4: this.carneUltimos4.trim(),
      })
      .pipe(
        finalize(() => {
          this.isLoading = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: async () => {
          this.showToast('Registro exitoso.', 'success');
          await this.router.navigateByUrl('/gastos', { replaceUrl: true });
        },
        error: (err) => {
          const msg = err?.error?.message || 'No se pudo completar el registro.';
          this.showToast(msg, 'danger');
        },
      });
  }

  private showToast(message: string, color: 'success' | 'danger'): void {
    this.toastMessage = message;
    this.toastColor = color;
    this.toastOpen = true;
  }
}
