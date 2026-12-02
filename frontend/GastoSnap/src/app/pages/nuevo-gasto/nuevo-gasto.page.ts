import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonBackButton,
  IonContent,
  IonItem,
  IonInput,
  IonSelect,
  IonSelectOption,
  IonDatetime,
  IonTextarea,
  IonButton,
  IonText,
  IonLoading,
  IonToast,
} from '@ionic/angular';
import { GastosService } from '../../core/gastos.service';

function fechaNoFuturaValidator(control: AbstractControl): ValidationErrors | null {
  if (!control.value) return null;
  const selected = new Date(control.value);
  if (isNaN(selected.getTime())) return { fechaInvalida: true };

  const hoy = new Date();
  hoy.setHours(23, 59, 59, 999);
  return selected.getTime() > hoy.getTime() ? { fechaFutura: true } : null;
}

function maxDosDecimalesValidator(control: AbstractControl): ValidationErrors | null {
  if (control.value === null || control.value === undefined || control.value === '') return null;
  const num = Number(control.value);
  if (isNaN(num) || num <= 0) return { montoInvalido: true };
  const valid = /^\d+(\.\d{1,2})?$/.test(String(control.value).trim());
  return valid ? null : { maxDecimales: true };
}

@Component({
  selector: 'app-nuevo-gasto',
  templateUrl: './nuevo-gasto.page.html',
  styleUrls: ['./nuevo-gasto.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonBackButton,
    IonContent,
    IonItem,
    IonInput,
    IonSelect,
    IonSelectOption,
    IonDatetime,
    IonTextarea,
    IonButton,
    IonText,
    IonLoading,
    IonToast,
  ],
})
export class NuevoGastoPage implements OnInit {
  private fb = inject(FormBuilder);
  private gastosService = inject(GastosService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  categorias = ['Alimentación', 'Transporte', 'Servicios', 'Entretenimiento', 'Otros'];
  maxFechaIso = new Date().toISOString();

  previewUrl: string | null = null;
  fotoBlob: Blob | null = null;
  fotoFileName = 'recibo.jpg';
  permisoCamaraDenegado = false;

  isLoading = false;
  toastOpen = false;
  toastMessage = '';
  toastColor: 'success' | 'danger' = 'success';

  form = this.fb.group({
    descripcion: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(50)]],
    monto: [null as number | null, [Validators.required, Validators.min(0.01), maxDosDecimalesValidator]],
    categoria: ['', [Validators.required]],
    fecha: [new Date().toISOString(), [Validators.required, fechaNoFuturaValidator]],
    nota: ['', [Validators.maxLength(150)]],
  });

  ngOnInit(): void {
    this.form.get('categoria')?.valueChanges.subscribe((cat) => {
      this.actualizarValidacionNota(cat || '');
    });
    this.actualizarValidacionNota(this.form.get('categoria')?.value || '');
  }

  get esMontoMayorIgual100(): boolean {
    const m = Number(this.form.get('monto')?.value ?? 0);
    return !isNaN(m) && m >= 100;
  }

  get formularioValido(): boolean {
    if (this.form.invalid) return false;
    if (this.esMontoMayorIgual100 && !this.fotoBlob) return false;
    return true;
  }

  private actualizarValidacionNota(categoria: string): void {
    const notaCtrl = this.form.get('nota');
    if (!notaCtrl) return;

    const validators = [Validators.maxLength(150)];
    if (categoria === 'Otros') {
      validators.unshift(Validators.required);
    }
    notaCtrl.setValidators(validators);
    notaCtrl.updateValueAndValidity();
  }

  async tomarFoto(): Promise<void> {
    this.permisoCamaraDenegado = false;
    try {
      const perms = await Camera.checkPermissions();
      if (perms.camera !== 'granted') {
        const req = await Camera.requestPermissions({ permissions: ['camera'] });
        if (req.camera !== 'granted') {
          this.permisoCamaraDenegado = true;
          this.showToast('Permiso de cámara denegado. Habilítalo en ajustes para capturar recibos.', 'danger');
          return;
        }
      }

      const photo = await Camera.getPhoto({
        quality: 70,
        width: 1024,
        allowEditing: false,
        resultType: CameraResultType.Base64,
        source: CameraSource.Camera,
      });

      if (photo.base64String) {
        const format = photo.format || 'jpeg';
        const mime = `image/${format === 'jpg' ? 'jpeg' : format}`;
        this.fotoFileName = `recibo_${Date.now()}.${format}`;
        this.fotoBlob = this.base64ToBlob(photo.base64String, mime);
        this.previewUrl = `data:${mime};base64,${photo.base64String}`;
      }
      this.cdr.detectChanges();
    } catch (err: any) {
      const msg = String(err?.message || '').toLowerCase();
      if (msg.includes('denied') || msg.includes('permission')) {
        this.permisoCamaraDenegado = true;
        this.showToast('Permiso de cámara denegado.', 'danger');
      } else {
        this.showToast('No se pudo capturar la fotografía.', 'danger');
      }
    }
  }

  guardar(): void {
    if (!this.formularioValido) {
      this.form.markAllAsTouched();
      if (this.esMontoMayorIgual100 && !this.fotoBlob) {
        this.showToast('La foto del recibo es obligatoria para montos desde Q100.00.', 'danger');
      }
      return;
    }

    const raw = this.form.getRawValue();
    this.isLoading = true;
    this.gastosService
      .crear({
        descripcion: String(raw.descripcion),
        monto: Number(raw.monto),
        categoria: String(raw.categoria),
        fecha: String(raw.fecha),
        nota: raw.nota ? String(raw.nota) : undefined,
        fotoBlob: this.fotoBlob,
        fotoFileName: this.fotoFileName,
      })
      .subscribe({
        next: async () => {
          this.isLoading = false;
          this.cdr.detectChanges();
          await new Promise((resolve) => setTimeout(resolve, 100));
          if (document.activeElement instanceof HTMLElement) {
            document.activeElement.blur();
          }
          await this.router.navigateByUrl('/gastos', { replaceUrl: true });
        },
        error: (err) => {
          this.isLoading = false;
          this.showToast(err?.error?.message || 'Error al guardar el gasto.', 'danger');
          this.cdr.detectChanges();
        },
      });
  }

  private base64ToBlob(base64: string, mimeType: string): Blob {
    const byteChars = atob(base64);
    const byteNumbers = new Array(byteChars.length);
    for (let i = 0; i < byteChars.length; i++) {
      byteNumbers[i] = byteChars.charCodeAt(i);
    }
    return new Blob([new Uint8Array(byteNumbers)], { type: mimeType });
  }

  private showToast(message: string, color: 'success' | 'danger'): void {
    this.toastMessage = message;
    this.toastColor = color;
    this.toastOpen = true;
  }
}
