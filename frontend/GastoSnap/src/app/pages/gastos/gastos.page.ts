import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonButton,
  IonContent,
  IonSelect,
  IonSelectOption,
  IonCard,
  IonCardHeader,
  IonCardTitle,
  IonCardSubtitle,
  IonCardContent,
  IonChip,
  IonLabel,
  IonFab,
  IonFabButton,
  IonSpinner,
  IonToast,
  IonAlert,
} from '@ionic/angular';
import { AuthService } from '../../core/auth.service';
import { GastoItem, GastosService } from '../../core/gastos.service';

@Component({
  selector: 'app-gastos',
  templateUrl: './gastos.page.html',
  styleUrls: ['./gastos.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonButton,
    IonContent,
    IonSelect,
    IonSelectOption,
    IonCard,
    IonCardHeader,
    IonCardTitle,
    IonCardSubtitle,
    IonCardContent,
    IonChip,
    IonLabel,
    IonFab,
    IonFabButton,
    IonSpinner,
    IonToast,
    IonAlert,
  ],
})
export class GastosPage {
  private gastosService = inject(GastosService);
  private auth = inject(AuthService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  categorias = ['Todas', 'Alimentación', 'Transporte', 'Servicios', 'Entretenimiento', 'Otros'];
  categoriaSeleccionada = 'Todas';
  gastos: GastoItem[] = [];
  totalAcumulado = 0;

  isLoading = false;
  toastOpen = false;
  toastMessage = '';
  toastColor: 'success' | 'danger' = 'success';

  alertOpen = false;
  gastoAEliminar: GastoItem | null = null;

  get headerTitle(): string {
    const user = this.auth.getUser();
    const nombre = user?.nombre || 'Usuario';
    const carne = user?.carneUltimos4 ? ` (${user.carneUltimos4})` : '';
    return `${nombre}${carne}`;
  }

  ionViewWillEnter(): void {
    this.cargarGastos();
  }

  cargarGastos(): void {
    this.isLoading = true;

    this.gastosService.listar(this.categoriaSeleccionada).subscribe({
      next: (res) => {
        this.gastos = res.gastos ?? [];
        this.totalAcumulado = res.totalAcumulado ?? 0;
        this.isLoading = false;

        this.cdr.detectChanges();
      },
      error: (err) => {
        this.isLoading = false;
        this.cdr.detectChanges();

        this.showToast(err?.error?.message || 'Error al cargar los gastos.', 'danger');
      },
    });
  }

  onFiltroChange(): void {
    this.cargarGastos();
  }

  confirmarEliminar(gasto: GastoItem): void {
    this.gastoAEliminar = gasto;
    this.alertOpen = true;
  }

  onAlertDismiss(ev: CustomEvent): void {
    const role = ev.detail?.role;
    const target = this.gastoAEliminar;
    this.alertOpen = false;
    this.gastoAEliminar = null;

    if (role === 'confirm' && target) {
      this.isLoading = true;
      this.gastosService.eliminar(target.id).subscribe({
        next: () => {
          this.isLoading = false;
          this.showToast('Gasto eliminado.', 'success');
          this.cargarGastos();
        },
        error: (err) => {
          this.isLoading = false;
          this.showToast(err?.error?.message || 'No se pudo eliminar el gasto.', 'danger');
        },
      });
    }
  }

  async cerrarSesion(): Promise<void> {
    await this.auth.logout();
    await this.router.navigateByUrl('/login', { replaceUrl: true });
  }

  private showToast(message: string, color: 'success' | 'danger'): void {
    this.toastMessage = message;
    this.toastColor = color;
    this.toastOpen = true;
  }
}
