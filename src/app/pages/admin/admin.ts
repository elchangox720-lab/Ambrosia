import { Component, ElementRef, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../core/auth.service';
import { CATEGORIES } from '../../core/catalog';
import { getApiError } from '../../core/error.util';
import {
  Category,
  CustomizationType,
  DeliveryConfig,
  DeliveryDaySchedule,
  DeliveryOrderSummary,
  DeliverySettings,
  DeliveryZone,
  Extra,
  ExtraKind,
  Product,
  ProductCustomizationGroup,
  ProductCustomizationOption,
} from '../../core/models';
import { DeliveryService, ZonePayload } from '../../core/delivery.service';
import { ExtraPayload, ExtraService } from '../../core/extra.service';
import { optimizeImageFile } from '../../core/image.util';
import { ALLERGENS, DIETARY } from '../../core/product-attributes';
import { ProductPayload, ProductService } from '../../core/product.service';
import { CopPipe } from '../../shared/cop.pipe';

type NoticeType = 'success' | 'error';
type FieldName =
  'name' | 'category' | 'description' | 'price' | 'oldPrice' | 'emoji' | 'promoTag' | 'rating';

interface Notice {
  type: NoticeType;
  text: string;
}

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

@Component({
  selector: 'app-admin',
  imports: [ReactiveFormsModule, FormsModule, CopPipe],
  templateUrl: './admin.html',
  styleUrl: './admin.css',
})
export class Admin implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly productService = inject(ProductService);
  private readonly extraService = inject(ExtraService);
  private readonly deliveryService = inject(DeliveryService);
  protected readonly auth = inject(AuthService);
  private readonly imageInput = viewChild<ElementRef<HTMLInputElement>>('imageInput');

  protected readonly categories = CATEGORIES.filter((item) => item.id !== 'todos');
  protected readonly products = signal<Product[]>([]);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly editingId = signal<string | null>(null);
  protected readonly originalImage = signal('');
  protected readonly imagePreview = signal('');
  protected readonly imageName = signal('');
  protected readonly imageError = signal('');
  protected readonly imageOptimizing = signal(false);
  protected readonly selectedFile = signal<File | null>(null);
  protected readonly notice = signal<Notice | null>(null);
  protected readonly deleting = signal<Product | null>(null);
  protected readonly deleteLoading = signal(false);
  protected readonly isEditing = computed(() => Boolean(this.editingId()));
  protected readonly productCount = computed(() => this.products().length);
  protected readonly customizationGroups = signal<ProductCustomizationGroup[]>([]);
  protected readonly customizationCount = computed(() =>
    this.customizationGroups().reduce((sum, group) => sum + group.options.length, 0),
  );
  protected readonly extras = signal<Extra[]>([]);
  protected readonly extrasOpen = signal(false);
  protected readonly extrasLoading = signal(true);
  protected readonly extraSaving = signal(false);
  protected readonly libraryExtras = computed(() =>
    this.extras().filter((extra) => extra.active && !extra.soldOut),
  );
  protected readonly deliveryOpen = signal(false);
  protected readonly ordersOpen = signal(false);
  protected readonly deliveryLoading = signal(true);
  protected readonly deliverySaving = signal(false);
  protected readonly deliveryStatus = signal<DeliveryConfig['service'] | null>(null);
  protected readonly deliveryZones = signal<DeliveryZone[]>([]);
  protected readonly deliveryOrders = signal<DeliveryOrderSummary[]>([]);
  protected readonly ordersLoading = signal(false);
  protected readonly ordersFilter = signal('');
  protected readonly ordersSearch = signal('');
  protected readonly dayNames = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  protected readonly displayDays = [1, 2, 3, 4, 5, 6, 0];
  protected readonly scheduleText = signal<Record<number, string>>({});
  protected readonly closedDatesText = signal('');
  protected readonly newZone = {
    name: '',
    fee: 3500,
    minMinutes: 10,
    maxMinutes: 20,
    sortOrder: 100,
  };
  protected readonly deliveryForm = {
    minOrderDelivery: 25000,
    minOrderPickup: 15000,
    freeDeliveryFrom: 60000,
    prepMinMinutes: 20,
    prepMaxMinutes: 30,
    extraDelayMinutes: 0,
    ordersPaused: false,
    pauseMessage: '',
    timezone: 'America/Bogota',
    allowScheduledOrders: true,
    deliveryMode: 'barrio' as 'barrio' | 'distance',
  };
  protected readonly allergens = ALLERGENS;
  protected readonly dietary = DIETARY;
  protected readonly selectedAllergens = signal<string[]>([]);
  protected readonly selectedDietary = signal<string[]>([]);
  protected readonly librarySelection: Record<string, string> = {};
  protected newExtra = {
    name: '',
    price: 0,
    kind: 'extra' as ExtraKind,
  };

  protected readonly form = this.fb.group({
    name: this.fb.nonNullable.control('', [
      Validators.required,
      Validators.minLength(2),
      Validators.maxLength(120),
    ]),
    category: this.fb.nonNullable.control('hamburguesas', [Validators.required]),
    description: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(2000)]),
    price: this.fb.nonNullable.control(0, [Validators.required, Validators.min(0)]),
    oldPrice: this.fb.control<number | null>(null, [Validators.min(0)]),
    emoji: this.fb.nonNullable.control('🍔', [Validators.maxLength(8)]),
    promoTag: this.fb.nonNullable.control('', [Validators.maxLength(40)]),
    rating: this.fb.nonNullable.control(5, [
      Validators.required,
      Validators.min(0),
      Validators.max(5),
    ]),
    featured: this.fb.nonNullable.control(false),
    offer: this.fb.nonNullable.control(false),
  });

  private noticeTimer?: ReturnType<typeof setTimeout>;

  ngOnInit() {
    this.auth.loadMe().subscribe((user) => {
      if (!user) {
        this.auth.logout();
      }
    });

    this.loadProducts();
    this.loadExtras();
    this.loadDelivery();
  }

  protected toggleExtras() {
    this.extrasOpen.set(!this.extrasOpen());
  }

  protected toggleDelivery() {
    this.deliveryOpen.set(!this.deliveryOpen());
  }

  protected toggleOrders() {
    this.ordersOpen.set(!this.ordersOpen());
    if (this.ordersOpen()) {
      this.loadOrders();
    }
  }

  protected loadDelivery() {
    this.deliveryLoading.set(true);

    this.deliveryService.adminConfig().subscribe({
      next: (response) => {
        this.deliveryLoading.set(false);
        this.deliveryZones.set(response.zones);
        this.deliveryStatus.set(response.service);
        this.applyDeliverySettings(response.settings);
      },
      error: (error) => {
        this.deliveryLoading.set(false);
        this.showNotice('error', getApiError(error));
      },
    });
  }

  protected saveDeliverySettings() {
    const schedule = this.readSchedule();

    if (!schedule) {
      this.showNotice('error', 'Revisa el horario. Usa el formato 11:00-15:00, 18:00-22:00.');
      return;
    }

    const form = this.deliveryForm;

    if (form.prepMaxMinutes < form.prepMinMinutes) {
      this.showNotice('error', 'El tiempo máximo debe ser mayor o igual al mínimo.');
      return;
    }

    const payload: Partial<DeliverySettings> = {
      ...form,
      schedule,
      closedDates: this.closedDatesText()
        .split(',')
        .map((date) => date.trim())
        .filter((date) => /^\d{4}-\d{2}-\d{2}$/.test(date)),
    };

    this.deliverySaving.set(true);
    this.deliveryService.saveSettings(payload).subscribe({
      next: (response) => {
        this.deliverySaving.set(false);
        this.deliveryStatus.set(response.service);
        this.applyDeliverySettings(response.settings);
        this.showNotice('success', response.message);
      },
      error: (error) => {
        this.deliverySaving.set(false);
        this.showNotice('error', getApiError(error));
      },
    });
  }

  protected toggleOrdersPaused() {
    const paused = !this.deliveryForm.ordersPaused;
    this.deliverySaving.set(true);

    this.deliveryService.pause(paused, this.deliveryForm.pauseMessage).subscribe({
      next: (response) => {
        this.deliverySaving.set(false);
        this.deliveryForm.ordersPaused = response.settings.ordersPaused;
        this.deliveryForm.pauseMessage = response.settings.pauseMessage;
        this.deliveryStatus.set(response.service);
        this.showNotice('success', response.message);
      },
      error: (error) => {
        this.deliverySaving.set(false);
        this.showNotice('error', getApiError(error));
      },
    });
  }

  protected addDelay() {
    this.deliverySaving.set(true);

    this.deliveryService.increaseDelay(10).subscribe({
      next: (response) => {
        this.deliverySaving.set(false);
        this.deliveryForm.extraDelayMinutes = response.settings.extraDelayMinutes;
        this.deliveryStatus.set(response.service);
        this.showNotice('success', response.message);
      },
      error: (error) => {
        this.deliverySaving.set(false);
        this.showNotice('error', getApiError(error));
      },
    });
  }

  protected addZone() {
    const payload: ZonePayload = {
      name: this.newZone.name.trim(),
      fee: Math.max(0, Math.round(Number(this.newZone.fee) || 0)),
      minMinutes: Math.max(0, Math.round(Number(this.newZone.minMinutes) || 0)),
      maxMinutes: Math.max(0, Math.round(Number(this.newZone.maxMinutes) || 0)),
      sortOrder: Math.max(0, Math.round(Number(this.newZone.sortOrder) || 0)),
      active: true,
    };

    if (payload.name.length < 2) {
      this.showNotice('error', 'Escribe el nombre del barrio.');
      return;
    }

    this.deliverySaving.set(true);
    this.deliveryService.createZone(payload).subscribe({
      next: (response) => {
        this.deliverySaving.set(false);
        this.newZone.name = '';
        this.showNotice('success', response.message);
        this.loadDelivery();
      },
      error: (error) => {
        this.deliverySaving.set(false);
        this.showNotice('error', getApiError(error));
      },
    });
  }

  protected saveZone(zone: DeliveryZone) {
    this.deliverySaving.set(true);
    this.deliveryService
      .updateZone(zone.id, {
        name: zone.name.trim(),
        fee: Math.max(0, Math.round(Number(zone.fee) || 0)),
        minMinutes: Math.max(0, Math.round(Number(zone.minMinutes) || 0)),
        maxMinutes: Math.max(0, Math.round(Number(zone.maxMinutes) || 0)),
        sortOrder: Math.max(0, Math.round(Number(zone.sortOrder) || 0)),
        active: zone.active !== false,
      })
      .subscribe({
        next: (response) => {
          this.deliverySaving.set(false);
          this.showNotice('success', response.message);
          this.loadDelivery();
        },
        error: (error) => {
          this.deliverySaving.set(false);
          this.showNotice('error', getApiError(error));
        },
      });
  }

  protected deactivateZone(zone: DeliveryZone) {
    this.deliverySaving.set(true);
    this.deliveryService.deactivateZone(zone.id).subscribe({
      next: (response) => {
        this.deliverySaving.set(false);
        this.showNotice('success', response.message);
        this.loadDelivery();
      },
      error: (error) => {
        this.deliverySaving.set(false);
        this.showNotice('error', getApiError(error));
      },
    });
  }

  protected loadOrders() {
    this.ordersLoading.set(true);
    this.deliveryService.orders(this.ordersFilter(), this.ordersSearch()).subscribe({
      next: (orders) => {
        this.deliveryOrders.set(orders);
        this.ordersLoading.set(false);
      },
      error: (error) => {
        this.ordersLoading.set(false);
        this.showNotice('error', getApiError(error));
      },
    });
  }

  protected setOrdersFilter(value: string) {
    this.ordersFilter.set(value);
    this.loadOrders();
  }

  protected trackDay(_index: number, day: number) {
    return day;
  }

  protected setScheduleDay(day: number, value: string) {
    this.scheduleText.set({ ...this.scheduleText(), [day]: value });
  }

  protected scheduleFor(day: number): string {
    return this.scheduleText()[day] || '';
  }

  protected orderTypeLabel(order: DeliveryOrderSummary): string {
    return order.deliveryType === 'domicilio' ? 'Domicilio' : 'Recoger';
  }

  protected formatOrderDate(value: string | null): string {
    if (!value) return '-';
    return new Intl.DateTimeFormat('es-CO', {
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(new Date(value));
  }

  protected loadExtras() {
    this.extrasLoading.set(true);

    this.extraService.listAdmin().subscribe({
      next: (items) => {
        this.extras.set(items);
        this.extrasLoading.set(false);
      },
      error: (error) => {
        this.extrasLoading.set(false);
        this.showNotice('error', getApiError(error));
      },
    });
  }

  protected loadProducts() {
    this.loading.set(true);

    this.productService.list({ force: true }).subscribe({
      next: (items) => {
        this.products.set(items);
        this.loading.set(false);
      },
      error: (error) => {
        this.loading.set(false);
        this.showNotice('error', getApiError(error));
      },
    });
  }

  protected createExtra() {
    const name = this.newExtra.name.trim();

    if (name.length < 2) {
      this.showNotice('error', 'El nombre del extra debe tener al menos 2 caracteres');
      return;
    }

    const payload: ExtraPayload = {
      name,
      price: Math.max(0, Math.round(Number(this.newExtra.price) || 0)),
      kind: this.newExtra.kind,
      active: true,
      soldOut: false,
    };

    this.extraSaving.set(true);

    this.extraService.create(payload).subscribe({
      next: (response) => {
        this.extraSaving.set(false);
        this.newExtra = { name: '', price: 0, kind: 'extra' };
        this.showNotice('success', response.message);
        this.loadExtras();
        this.loadProducts();
      },
      error: (error) => {
        this.extraSaving.set(false);
        this.showNotice('error', getApiError(error));
      },
    });
  }

  protected saveExtra(extra: Extra) {
    const name = extra.name.trim();

    if (name.length < 2) {
      this.showNotice('error', 'El nombre del extra debe tener al menos 2 caracteres');
      return;
    }

    this.extraSaving.set(true);

    this.extraService
      .update(extra.id, {
        name,
        price: Math.max(0, Math.round(Number(extra.price) || 0)),
        kind: extra.kind,
        active: extra.active,
        soldOut: extra.soldOut,
      })
      .subscribe({
        next: (response) => {
          this.extraSaving.set(false);
          this.showNotice('success', response.message);
          this.loadExtras();
          this.loadProducts();
        },
        error: (error) => {
          this.extraSaving.set(false);
          this.showNotice('error', getApiError(error));
        },
      });
  }

  protected toggleExtraActive(extra: Extra) {
    extra.active = !extra.active;
    this.saveExtra(extra);
  }

  protected toggleExtraSoldOut(extra: Extra) {
    extra.soldOut = !extra.soldOut;
    this.saveExtra(extra);
  }

  protected setLibrarySelection(groupId: string, extraId: string) {
    this.librarySelection[groupId] = extraId;
  }

  protected addExtraFromLibrary(groupIndex: number) {
    const group = this.customizationGroups()[groupIndex];

    if (!group) return;

    const extraId = this.librarySelection[group.id];
    const extra = this.extras().find((item) => item.id === extraId);

    if (!extra) {
      this.showNotice('error', 'Selecciona un extra de la biblioteca');
      return;
    }

    if (group.options.some((option) => option.extraId === extra.id)) {
      this.showNotice('error', 'Ese extra ya está agregado a este producto');
      return;
    }

    const groups = this.customizationGroups().map((item, index) => {
      if (index !== groupIndex) return item;

      return {
        ...item,
        options: [
          ...item.options,
          {
            id: extra.id,
            extraId: extra.id,
            name: extra.name,
            price: extra.price,
            available: extra.active && !extra.soldOut,
          },
        ],
      };
    });

    this.librarySelection[group.id] = '';
    this.customizationGroups.set(groups);
  }

  protected isLibraryOption(option: ProductCustomizationOption): boolean {
    return Boolean(option.extraId);
  }

  protected async onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) {
      return;
    }

    this.imageError.set('');

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      this.imageError.set('Solo se permiten imágenes JPG, PNG o WEBP');
      input.value = '';
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      this.imageError.set('La imagen no puede superar los 4 MB');
      input.value = '';
      return;
    }

    this.imageOptimizing.set(true);
    this.imageName.set(`Optimizando ${file.name}...`);

    try {
      const optimized = await optimizeImageFile(file);
      this.imagePreview.set(optimized);
      this.selectedFile.set(file);
      this.imageName.set(`${file.name} · optimizada`);
    } catch {
      this.imageError.set('No se pudo procesar la imagen');
      input.value = '';
      this.imageName.set('');
    } finally {
      this.imageOptimizing.set(false);
    }
  }

  protected clearImage() {
    this.selectedFile.set(null);
    this.imageName.set('');
    this.imageError.set('');
    this.imagePreview.set(this.originalImage());
    this.resetFileInput();
  }

  protected startEdit(product: Product) {
    this.editingId.set(product.id);
    this.originalImage.set(product.image);
    this.form.setValue({
      name: product.name,
      category: product.category,
      description: product.description,
      price: product.price,
      oldPrice: product.oldPrice ?? null,
      emoji: product.emoji || '🍔',
      promoTag: product.promoTag || '',
      rating: product.rating ?? 5,
      featured: Boolean(product.featured),
      offer: Boolean(product.offer),
    });
    this.customizationGroups.set(
      (product.customizationGroups ?? []).map((group) => ({
        ...group,
        options: (group.options ?? []).map((option) => ({ ...option })),
      })),
    );
    this.selectedAllergens.set([...(product.allergens ?? [])]);
    this.selectedDietary.set([...(product.dietary ?? [])]);
    this.imagePreview.set(product.image);
    this.imageName.set('');
    this.imageError.set('');
    this.selectedFile.set(null);
    this.resetFileInput();
    this.focusForm();
  }

  protected cancelEdit() {
    this.editingId.set(null);
    this.originalImage.set('');
    this.form.reset({
      name: '',
      category: 'hamburguesas',
      description: '',
      price: 0,
      oldPrice: null,
      emoji: '🍔',
      promoTag: '',
      rating: 5,
      featured: false,
      offer: false,
    });
    this.customizationGroups.set([]);
    this.selectedAllergens.set([]);
    this.selectedDietary.set([]);
    this.imagePreview.set('');
    this.imageName.set('');
    this.imageError.set('');
    this.selectedFile.set(null);
    this.resetFileInput();
  }

  protected submit() {
    if (this.imageOptimizing()) {
      this.imageError.set('Espera mientras optimizamos la imagen');
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    if (!this.imagePreview()) {
      this.imageError.set('Selecciona una imagen para el producto');
      return;
    }

    const value = this.form.getRawValue();
    const id = this.editingId();
    const payload: ProductPayload = {
      name: value.name.trim(),
      category: value.category as Category,
      description: value.description.trim(),
      price: Number(value.price),
      oldPrice: value.oldPrice ? Number(value.oldPrice) : null,
      emoji: value.emoji.trim() || '🍔',
      promoTag: value.promoTag.trim(),
      featured: Boolean(value.featured),
      offer: Boolean(value.offer),
      rating: Number(value.rating),
      allergens: this.selectedAllergens(),
      dietary: this.selectedDietary(),
      customizationGroups: this.buildCustomizationGroups(),
    };

    if (!id || this.selectedFile()) {
      payload.image = this.imagePreview();
    }

    this.saving.set(true);

    const request = id
      ? this.productService.update(id, payload)
      : this.productService.create(payload);

    request.subscribe({
      next: (response) => {
        this.saving.set(false);
        this.showNotice('success', response.message);
        this.loadProducts();
        this.cancelEdit();
      },
      error: (error) => {
        this.saving.set(false);
        this.showNotice('error', getApiError(error));
      },
    });
  }

  protected confirmDelete(product: Product) {
    this.deleting.set(product);
  }

  protected cancelDelete() {
    if (this.deleteLoading()) return;
    this.deleting.set(null);
  }

  protected deleteConfirmed() {
    const product = this.deleting();

    if (!product) return;

    this.deleteLoading.set(true);

    this.productService.delete(product.id).subscribe({
      next: (response) => {
        this.deleteLoading.set(false);
        this.deleting.set(null);
        this.showNotice('success', response.message);

        if (this.editingId() === product.id) {
          this.cancelEdit();
        }

        this.loadProducts();
      },
      error: (error) => {
        this.deleteLoading.set(false);
        this.showNotice('error', getApiError(error));
      },
    });
  }

  protected addCustomizationGroup() {
    const group: ProductCustomizationGroup = {
      id: this.createCustomizationId('grupo'),
      name: '',
      type: 'multiple',
      required: false,
      maxSelections: 0,
      options: [],
    };

    this.customizationGroups.set([...this.customizationGroups(), group]);
  }

  protected removeCustomizationGroup(index: number) {
    this.customizationGroups.set(
      this.customizationGroups().filter((_, groupIndex) => groupIndex !== index),
    );
  }

  protected addCustomizationOption(groupIndex: number) {
    const groups = this.customizationGroups().map((group, index) => {
      if (index !== groupIndex) return group;

      const option: ProductCustomizationOption = {
        id: this.createCustomizationId('opcion'),
        name: '',
        price: 0,
        available: true,
      };

      return { ...group, options: [...group.options, option] };
    });

    this.customizationGroups.set(groups);
  }

  protected removeCustomizationOption(groupIndex: number, optionIndex: number) {
    const groups = this.customizationGroups().map((group, index) => {
      if (index !== groupIndex) return group;

      return {
        ...group,
        options: group.options.filter((_, currentIndex) => currentIndex !== optionIndex),
      };
    });

    this.customizationGroups.set(groups);
  }

  protected setGroupType(groupIndex: number, type: CustomizationType) {
    const groups = this.customizationGroups().map((group, index) => {
      if (index !== groupIndex) return group;

      return {
        ...group,
        type,
        maxSelections: type === 'single' ? 1 : group.maxSelections,
        required: type === 'single' ? true : group.required,
      };
    });

    this.customizationGroups.set(groups);
  }

  protected customizeOptionLabel(group: ProductCustomizationGroup): string {
    if (group.type === 'single') return 'El cliente elige 1 opción';
    return group.maxSelections > 0
      ? `El cliente elige hasta ${group.maxSelections} opción(es)`
      : 'El cliente puede elegir varias opciones';
  }

  protected fieldError(control: FieldName) {
    const field = this.form.controls[control];

    if (!field.touched || field.valid) return '';

    if (field.hasError('required')) return 'Este campo es obligatorio';

    if (field.hasError('minlength')) {
      return control === 'name'
        ? 'El nombre debe tener al menos 2 caracteres'
        : 'El valor es demasiado corto';
    }

    if (field.hasError('maxlength')) {
      if (control === 'name') return 'El nombre no puede superar los 120 caracteres';
      if (control === 'description') {
        return 'La descripción no puede superar los 2000 caracteres';
      }
      if (control === 'emoji') return 'El emoji no puede superar los 8 caracteres';
      if (control === 'promoTag') {
        return 'La etiqueta no puede superar los 40 caracteres';
      }
    }

    if (field.hasError('min')) {
      if (control === 'price' || control === 'oldPrice') {
        return 'El precio no puede ser negativo';
      }
      if (control === 'rating') return 'La calificación mínima es 0';
    }

    if (field.hasError('max')) return 'La calificación máxima es 5';

    return '';
  }

  protected categoryLabel(category: string) {
    return this.categories.find((item) => item.id === category)?.label ?? category;
  }

  protected toggleAllergen(id: string) {
    this.selectedAllergens.set(this.toggleValue(this.selectedAllergens(), id));
  }

  protected toggleDietary(id: string) {
    this.selectedDietary.set(this.toggleValue(this.selectedDietary(), id));
  }

  private toggleValue(values: string[], id: string): string[] {
    return values.includes(id) ? values.filter((value) => value !== id) : [...values, id];
  }

  protected focusForm() {
    document.getElementById('product-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });

    window.setTimeout(() => {
      document.getElementById('product-name')?.focus();
    }, 350);
  }

  protected logout() {
    this.auth.logout('/admin/login');
  }

  protected showNotice(type: NoticeType, text: string) {
    this.notice.set({ type, text });

    if (this.noticeTimer) {
      clearTimeout(this.noticeTimer);
    }

    this.noticeTimer = setTimeout(() => this.notice.set(null), 4500);
  }

  private applyDeliverySettings(settings: DeliverySettings) {
    this.deliveryForm.minOrderDelivery = settings.minOrderDelivery;
    this.deliveryForm.minOrderPickup = settings.minOrderPickup;
    this.deliveryForm.freeDeliveryFrom = settings.freeDeliveryFrom;
    this.deliveryForm.prepMinMinutes = settings.prepMinMinutes;
    this.deliveryForm.prepMaxMinutes = settings.prepMaxMinutes;
    this.deliveryForm.extraDelayMinutes = settings.extraDelayMinutes;
    this.deliveryForm.ordersPaused = settings.ordersPaused;
    this.deliveryForm.pauseMessage = settings.pauseMessage || '';
    this.deliveryForm.timezone = settings.timezone || 'America/Bogota';
    this.deliveryForm.allowScheduledOrders = settings.allowScheduledOrders;
    this.deliveryForm.deliveryMode = settings.deliveryMode || 'barrio';

    const text: Record<number, string> = {};
    for (const entry of settings.schedule || []) {
      text[entry.day] = (entry.ranges || [])
        .map((range) => `${range.open}-${range.close}`)
        .join(', ');
    }
    this.scheduleText.set(text);
    this.closedDatesText.set((settings.closedDates || []).join(', '));
  }

  private readSchedule(): DeliveryDaySchedule[] | null {
    const result: DeliveryDaySchedule[] = [];

    for (let day = 0; day <= 6; day += 1) {
      const raw = this.scheduleFor(day);
      const ranges: DeliveryDaySchedule['ranges'] = [];

      if (raw.trim()) {
        for (const chunk of raw.split(',')) {
          const match = /^\s*([01]\d|2[0-3]):([0-5]\d)\s*-\s*([01]\d|2[0-3]):([0-5]\d)\s*$/.exec(
            chunk,
          );

          if (!match) return null;

          const open = `${match[1]}:${match[2]}`;
          const close = `${match[3]}:${match[4]}`;

          if (close <= open) return null;

          ranges.push({ open, close });
        }
      }

      result.push({ day, ranges });
    }

    return result;
  }

  private buildCustomizationGroups(): ProductCustomizationGroup[] {
    const groups: ProductCustomizationGroup[] = [];
    const groupIds = new Set<string>();

    for (const group of this.customizationGroups()) {
      const name = group.name.trim().slice(0, 80);
      if (!name) continue;

      const optionIds = new Set<string>();
      const options = group.options
        .map((option) => {
          const optionName = option.name.trim().slice(0, 80);
          if (!optionName) return null;

          return {
            id: this.uniqueCustomizationId(option.id, 'opcion', optionIds),
            name: optionName,
            price: Math.max(0, Math.round(Number(option.price) || 0)),
            available: option.available !== false,
            ...(option.extraId ? { extraId: option.extraId } : {}),
          };
        })
        .filter((option): option is ProductCustomizationOption => Boolean(option));

      if (options.length === 0) continue;

      const type: CustomizationType = group.type === 'single' ? 'single' : 'multiple';
      let maxSelections =
        type === 'single' ? 1 : Math.max(0, Math.floor(Number(group.maxSelections) || 0));
      if (maxSelections > 30) maxSelections = 30;

      groups.push({
        id: this.uniqueCustomizationId(group.id, 'grupo', groupIds),
        name,
        type,
        required: type === 'single' ? true : Boolean(group.required),
        maxSelections,
        options,
      });
    }

    return groups;
  }

  private uniqueCustomizationId(value: string, fallback: string, used: Set<string>) {
    const base =
      String(value || '')
        .trim()
        .slice(0, 80) || fallback;
    let id = base;
    let suffix = 2;

    while (used.has(id)) {
      id = `${base}-${suffix}`;
      suffix += 1;
    }

    used.add(id);
    return id;
  }

  private createCustomizationId(prefix: string) {
    const random =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID().slice(0, 8)
        : Math.random().toString(36).slice(2, 10);

    return `${prefix}-${random}`;
  }

  private resetFileInput() {
    const input = this.imageInput()?.nativeElement;

    if (input) {
      input.value = '';
    }
  }
}
