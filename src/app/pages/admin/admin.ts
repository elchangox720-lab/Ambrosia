import { Component, ElementRef, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../core/auth.service';
import { CATEGORIES } from '../../core/catalog';
import { getApiError } from '../../core/error.util';
import {
  Category,
  CustomizationType,
  Extra,
  ExtraKind,
  Product,
  ProductCustomizationGroup,
  ProductCustomizationOption,
} from '../../core/models';
import { ExtraPayload, ExtraService } from '../../core/extra.service';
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
  }

  protected toggleExtras() {
    this.extrasOpen.set(!this.extrasOpen());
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

    this.productService.list().subscribe({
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

  protected onFileSelected(event: Event) {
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

    const reader = new FileReader();

    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';

      if (!result) {
        this.imageError.set('No se pudo leer la imagen');
        return;
      }

      this.imagePreview.set(result);
      this.selectedFile.set(file);
      this.imageName.set(file.name);
    };

    reader.onerror = () => {
      this.imageError.set('No se pudo leer la imagen');
    };

    reader.readAsDataURL(file);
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
