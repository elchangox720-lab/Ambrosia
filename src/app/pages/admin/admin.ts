import {
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { AuthService } from '../../core/auth.service';
import { CATEGORIES } from '../../core/catalog';
import { getApiError } from '../../core/error.util';
import {
  Category,
  CustomizationType,
  DeliveryConfig,
  DeliveryDaySchedule,
  DeliverySettings,
  DeliveryZone,
  Extra,
  ExtraKind,
  Product,
  ProductCustomizationGroup,
  ProductCustomizationOption,
} from '../../core/models';
import {
  AdminCustomer,
  AdminOrder,
  AdminOverview,
  AdminReport,
  AdminSalesResponse,
  AdminService,
  AdminUser,
  InventoryItem,
} from '../../core/admin.service';
import { DeliveryService, ZonePayload } from '../../core/delivery.service';
import { ExtraPayload, ExtraService } from '../../core/extra.service';
import { optimizeImageFile } from '../../core/image.util';
import { ALLERGENS, DIETARY } from '../../core/product-attributes';
import { ProductPayload, ProductService } from '../../core/product.service';
import { CopPipe } from '../../shared/cop.pipe';

type NoticeType = 'success' | 'error';
type AdminSection =
  | 'panel'
  | 'pedidos'
  | 'ventas'
  | 'productos'
  | 'categorias'
  | 'inventario'
  | 'clientes'
  | 'reportes'
  | 'usuarios'
  | 'configuracion';

interface AdminNavItem {
  id: AdminSection;
  label: string;
  paths: string[];
}
type FieldName =
  'name' | 'category' | 'description' | 'price' | 'oldPrice' | 'emoji' | 'promoTag' | 'rating';
type ProductSort = 'relevancia' | 'nombre' | 'precio-asc' | 'precio-desc' | 'stock';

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
  styleUrls: ['./admin.css', './admin-panel.css'],
})
export class Admin implements OnInit, OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly productService = inject(ProductService);
  private readonly extraService = inject(ExtraService);
  private readonly deliveryService = inject(DeliveryService);
  private readonly adminService = inject(AdminService);
  protected readonly auth = inject(AuthService);
  private readonly imageInput = viewChild<ElementRef<HTMLInputElement>>('imageInput');

  protected readonly navigation: AdminNavItem[] = [
    {
      id: 'panel',
      label: 'Panel',
      paths: ['M4 4h7v7H4z', 'M13 4h7v7h-7z', 'M4 13h7v7H4z', 'M13 13h7v7h-7z'],
    },
    {
      id: 'pedidos',
      label: 'Pedidos',
      paths: ['M6 2h12v20l-3-2-3 2-3-2-3 2Z', 'M9 7h6', 'M9 11h6', 'M9 15h4'],
    },
    {
      id: 'ventas',
      label: 'Ventas',
      paths: ['M3 17l6-6 4 4 7-8', 'M14 7h6v6'],
    },
    {
      id: 'productos',
      label: 'Productos',
      paths: ['M4 7.5 12 3l8 4.5v9L12 21l-8-4.5v-9Z', 'm4 7.5 8 4.5 8-4.5', 'M12 12v9'],
    },
    {
      id: 'categorias',
      label: 'Categorías',
      paths: ['M20 13 13 20l-9-9V4h7Z', 'M8 8h.01'],
    },
    {
      id: 'inventario',
      label: 'Inventario',
      paths: ['M12 3 3 8l9 5 9-5-9-5Z', 'M3 12l9 5 9-5', 'M3 16l9 5 9-5'],
    },
    {
      id: 'clientes',
      label: 'Clientes',
      paths: [
        'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2',
        'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z',
        'M22 21v-2a4 4 0 0 0-3-3.87',
        'M16 3.13a4 4 0 0 1 0 7.75',
      ],
    },
    {
      id: 'reportes',
      label: 'Reportes',
      paths: [
        'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z',
        'M14 2v6h6',
        'M8 17v-3',
        'M12 17v-6',
        'M16 17v-2',
      ],
    },
    {
      id: 'usuarios',
      label: 'Usuarios',
      paths: [
        'M4 5h16v14H4z',
        'M8 9h8',
        'M8 13h5',
        'M17 17h.01',
      ],
    },
    {
      id: 'configuracion',
      label: 'Configuración',
      paths: [
        'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z',
        'M12 2v3',
        'M12 19v3',
        'M2 12h3',
        'M19 12h3',
        'M4.9 4.9 7 7',
        'M17 17l2.1 2.1',
        'M19.1 4.9 17 7',
        'M7 17l-2.1 2.1',
      ],
    },
  ];
  protected readonly activeSection = signal<AdminSection>('panel');
  protected readonly sidebarOpen = signal(false);
  protected readonly overview = signal<AdminOverview | null>(null);
  protected readonly overviewLoading = signal(true);
  protected readonly customers = signal<AdminCustomer[]>([]);
  protected readonly customersLoading = signal(false);
  protected readonly customerSearch = signal('');
  protected readonly registeredCustomers = signal(0);
  protected readonly inventory = signal<InventoryItem[]>([]);
  protected readonly inventoryLoading = signal(false);
  protected readonly inventorySaving = signal('');
  protected readonly inventoryLowStock = signal(0);
  protected readonly sales = signal<AdminSalesResponse | null>(null);
  protected readonly salesLoading = signal(false);
  protected readonly salesFrom = signal(this.defaultRangeStart(30));
  protected readonly salesTo = signal(this.defaultRangeEnd());
  protected readonly salesSearch = signal('');
  protected readonly report = signal<AdminReport | null>(null);
  protected readonly reportLoading = signal(false);
  protected readonly reportDays = signal(30);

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
  protected readonly productSearch = signal('');
  protected readonly productCategory = signal('todos');
  protected readonly productSort = signal<ProductSort>('relevancia');
  protected readonly productFormOpen = signal(false);
  protected readonly productMetrics = computed(() => {
    const items = this.products();
    const available = items.filter(
      (product) => !product.stockEnabled || Number(product.stock ?? 0) > 0,
    );
    const out = items.filter(
      (product) => product.stockEnabled && Number(product.stock ?? 0) <= 0,
    );
    const low = items.filter((product) => {
      if (!product.stockEnabled) return false;
      const stock = Number(product.stock ?? 0);
      return stock > 0 && stock <= Number(product.lowStockThreshold ?? 5);
    });
    const offers = items.filter(
      (product) =>
        product.offer ||
        Boolean(product.promoTag) ||
        Boolean(product.oldPrice && product.oldPrice > product.price),
    );

    return {
      total: items.length,
      available: available.length,
      stockAlerts: low.length + out.length,
      low: low.length,
      out: out.length,
      offers: offers.length,
    };
  });
  protected readonly productCategories = computed(() => [
    { id: 'todos', label: 'Todos', count: this.products().length },
    ...this.categories.map((category) => ({
      id: category.id,
      label: `${category.emoji} ${category.label}`,
      count: this.products().filter((product) => product.category === category.id).length,
    })),
  ]);
  protected readonly filteredProducts = computed(() => {
    const query = this.productSearch().trim().toLowerCase();
    const category = this.productCategory();
    const sort = this.productSort();
    let items = this.products();

    if (category !== 'todos') {
      items = items.filter((product) => product.category === category);
    }

    if (query) {
      items = items.filter((product) =>
        [product.name, product.description, product.promoTag ?? '']
          .join(' ')
          .toLowerCase()
          .includes(query),
      );
    }

    if (sort === 'nombre') {
      return [...items].sort((a, b) => a.name.localeCompare(b.name, 'es'));
    }

    if (sort === 'precio-asc') {
      return [...items].sort((a, b) => a.price - b.price);
    }

    if (sort === 'precio-desc') {
      return [...items].sort((a, b) => b.price - a.price);
    }

    if (sort === 'stock') {
      return [...items].sort((a, b) => {
        const aStock = a.stockEnabled ? Number(a.stock ?? 0) : Number.MAX_SAFE_INTEGER;
        const bStock = b.stockEnabled ? Number(b.stock ?? 0) : Number.MAX_SAFE_INTEGER;
        return aStock - bStock;
      });
    }

    return items;
  });
  protected readonly hasProductFilters = computed(
    () => Boolean(this.productSearch().trim()) || this.productCategory() !== 'todos',
  );
  protected readonly categoryStats = computed(() =>
    this.categories.map((category) => {
      const items = this.products().filter((product) => product.category === category.id);
      const active = items.filter(
        (product) => !product.stockEnabled || Number(product.stock ?? 0) > 0,
      );
      const average = items.length
        ? Math.round(items.reduce((sum, product) => sum + product.price, 0) / items.length)
        : 0;

      return {
        ...category,
        count: items.length,
        active: active.length,
        average,
      };
    }),
  );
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
  protected readonly deliveryLoading = signal(true);
  protected readonly deliverySaving = signal(false);
  protected readonly deliveryStatus = signal<DeliveryConfig['service'] | null>(null);
  protected readonly deliveryZones = signal<DeliveryZone[]>([]);
  protected readonly adminOrders = signal<AdminOrder[]>([]);
  protected readonly orderUpdating = signal('');
  protected readonly ordersLoading = signal(false);
  protected readonly ordersFilter = signal('');
  protected readonly ordersSearch = signal('');
  protected readonly expandedOrderId = signal('');
  protected readonly paymentUpdating = signal('');
  protected readonly whatsappSending = signal('');
  protected readonly users = signal<AdminUser[]>([]);
  protected readonly usersLoading = signal(false);
  protected readonly userRoleSaving = signal('');
  protected readonly orderStatuses = [
    { value: 'nuevo', label: 'Pendiente' },
    { value: 'en_preparacion', label: 'En preparación' },
    { value: 'listo', label: 'Listo' },
    { value: 'entregado', label: 'Entregado' },
    { value: 'cancelado', label: 'Cancelado' },
  ];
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
  private overviewTimer?: ReturnType<typeof setInterval>;

  ngOnInit() {
    this.auth.loadMe().subscribe((user) => {
      if (!user) {
        this.auth.logout('/cuenta/login');
      }
    });

    this.loadOverview();
    this.loadProducts();
    this.loadExtras();
    this.loadDelivery();

    this.overviewTimer = setInterval(() => {
      if (this.activeSection() === 'panel' && !this.overviewLoading()) {
        this.loadOverview();
      }
    }, 60000);
  }

  ngOnDestroy() {
    if (this.noticeTimer) clearTimeout(this.noticeTimer);
    if (this.overviewTimer) clearInterval(this.overviewTimer);
  }

  protected goTo(section: AdminSection) {
    this.activeSection.set(section);
    this.sidebarOpen.set(false);

    if (section === 'panel') {
      this.loadOverview();
    } else if (section === 'clientes') {
      this.loadCustomers();
    } else if (section === 'inventario') {
      this.loadInventory();
    } else if (section === 'ventas') {
      this.loadSales();
    } else if (section === 'pedidos') {
      this.loadOrders();
    } else if (section === 'reportes') {
      this.loadReports();
    } else if (section === 'productos') {
      this.loadProducts();
      this.loadExtras();
    } else if (section === 'categorias') {
      this.loadProducts();
    } else if (section === 'usuarios') {
      this.loadUsers();
    } else if (section === 'configuracion') {
      this.loadDelivery();
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  protected toggleSidebar() {
    this.sidebarOpen.update((open) => !open);
  }

  protected quickAction(action: 'venta' | 'pedido' | 'producto') {
    if (action === 'producto') {
      this.goTo('productos');
      window.setTimeout(() => this.focusForm(), 120);
    } else if (action === 'pedido') {
      this.goTo('pedidos');
    } else {
      this.goTo('ventas');
    }
  }

  protected loadOverview() {
    this.overviewLoading.set(true);

    this.adminService.overview().subscribe({
      next: (overview) => {
        this.overview.set(overview);
        this.overviewLoading.set(false);
      },
      error: (error) => {
        this.overviewLoading.set(false);
        this.showNotice('error', getApiError(error));
      },
    });
  }

  protected loadCustomers() {
    this.customersLoading.set(true);

    this.adminService.customers(this.customerSearch()).subscribe({
      next: (response) => {
        this.customers.set(response.customers);
        this.registeredCustomers.set(response.registeredCustomers);
        this.customersLoading.set(false);
      },
      error: (error) => {
        this.customersLoading.set(false);
        this.showNotice('error', getApiError(error));
      },
    });
  }

  protected loadInventory() {
    this.inventoryLoading.set(true);

    this.adminService.inventory().subscribe({
      next: (response) => {
        this.inventory.set(response.items);
        this.inventoryLowStock.set(response.lowStock);
        this.inventoryLoading.set(false);
      },
      error: (error) => {
        this.inventoryLoading.set(false);
        this.showNotice('error', getApiError(error));
      },
    });
  }

  protected saveInventory(item: InventoryItem) {
    this.inventorySaving.set(item.id);

    this.adminService
      .updateInventory(item.id, {
        stockEnabled: item.stockEnabled,
        stock: Math.max(0, Math.round(Number(item.stock) || 0)),
        lowStockThreshold: Math.max(0, Math.round(Number(item.lowStockThreshold) || 0)),
      })
      .subscribe({
        next: (response) => {
          this.inventorySaving.set('');
          this.inventory.update((items) =>
            items.map((current) => (current.id === response.item.id ? response.item : current)),
          );
          this.inventoryLowStock.set(
            this.inventory().filter(
              (current) => current.status === 'Agotado' || current.status === 'Bajo',
            ).length,
          );
          this.showNotice('success', response.message);
          this.loadOverview();
        },
        error: (error) => {
          this.inventorySaving.set('');
          this.showNotice('error', getApiError(error));
        },
      });
  }

  protected loadSales() {
    this.salesLoading.set(true);

    this.adminService
      .sales(this.salesFrom(), this.salesTo(), this.salesSearch())
      .subscribe({
        next: (response) => {
          this.sales.set(response);
          this.salesLoading.set(false);
        },
        error: (error) => {
          this.salesLoading.set(false);
          this.showNotice('error', getApiError(error));
        },
      });
  }

  protected loadReports() {
    this.reportLoading.set(true);

    this.adminService.reports(this.reportDays()).subscribe({
      next: (report) => {
        this.report.set(report);
        this.reportLoading.set(false);
      },
      error: (error) => {
        this.reportLoading.set(false);
        this.showNotice('error', getApiError(error));
      },
    });
  }

  protected setReportDays(value: string) {
    this.reportDays.set(Number(value) || 30);
    this.loadReports();
  }

  protected reportBarHeight(total: number): number {
    const max = Math.max(...(this.report()?.series ?? []).map((point) => point.total), 1);
    return Math.max(4, Math.round((total / max) * 100));
  }

  protected overviewBarHeight(total: number): number {
    const max = Math.max(...(this.overview()?.series ?? []).map((point) => point.total), 1);
    return Math.max(4, Math.round((total / max) * 100));
  }

  protected inventoryStatusClass(item: InventoryItem): string {
    if (item.status === 'Agotado') return 'stock-badge stock-badge--off';
    if (item.status === 'Bajo') return 'stock-badge stock-badge--low';
    if (item.status === 'Disponible') return 'stock-badge stock-badge--ok';
    return 'stock-badge';
  }

  protected reportDateLabel(value: string): string {
    const date = new Date(`${value}T12:00:00`);
    return new Intl.DateTimeFormat('es-CO', { day: '2-digit', month: 'short' }).format(date);
  }

  private defaultRangeStart(days: number): string {
    const date = new Date();
    date.setDate(date.getDate() - days);
    return this.dateInputValue(date);
  }

  private defaultRangeEnd(): string {
    return this.dateInputValue(new Date());
  }

  private dateInputValue(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  protected toggleExtras() {
    this.extrasOpen.set(!this.extrasOpen());
  }

  protected toggleDelivery() {
    this.deliveryOpen.set(!this.deliveryOpen());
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
    this.adminService.orders(this.ordersFilter(), this.ordersSearch()).subscribe({
      next: (response) => {
        this.adminOrders.set(response.orders);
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

  protected setOrdersSearch(value: string) {
    this.ordersSearch.set(value);
    this.loadOrders();
  }

  protected updateOrderStatus(order: AdminOrder, status: string) {
    if (!status || status === order.status || this.orderUpdating()) return;

    this.orderUpdating.set(order._id);
    this.adminService.updateOrderStatus(order._id, status).subscribe({
      next: (response) => {
        this.orderUpdating.set('');
        this.adminOrders.update((orders) =>
          orders.map((item) =>
            item._id === order._id
              ? {
                  ...item,
                  status,
                  statusHistory: response.order?.statusHistory ?? item.statusHistory,
                  items:
                    status === 'cancelado'
                      ? item.items.map((orderItem) => ({ ...orderItem, stockDeducted: 0 }))
                      : item.items,
                }
              : item,
          ),
        );
        this.showNotice('success', response.message);
        this.loadOverview();
      },
      error: (error) => {
        this.orderUpdating.set('');
        this.showNotice('error', getApiError(error));
      },
    });
  }

  protected toggleOrderDetail(id: string) {
    this.expandedOrderId.update((current) => (current === id ? '' : id));
  }

  protected setOrderPaymentAmount(order: AdminOrder, rawValue: unknown) {
    const value = Math.max(0, Math.round(Number(rawValue) || 0));
    this.adminOrders.update((orders) =>
      orders.map((item) =>
        item._id === order._id ? { ...item, amountReceived: value } : item,
      ),
    );
  }

  protected updateOrderPayment(order: AdminOrder, paymentStatus: string) {
    if (!paymentStatus || this.paymentUpdating()) return;

    const amount = Math.max(0, Math.round(Number(order.amountReceived) || 0));
    const payload =
      paymentStatus === 'PAGADO'
        ? { paymentStatus, amountReceived: Math.max(0, Math.round(Number(order.total) || 0)) }
        : { paymentStatus, amountReceived: amount };

    this.paymentUpdating.set(order._id);
    this.adminService.updateOrderPayment(order._id, payload).subscribe({
      next: (response) => {
        this.paymentUpdating.set('');
        this.adminOrders.update((orders) =>
          orders.map((item) =>
            item._id === order._id
              ? {
                  ...item,
                  paymentStatus: response.payment.paymentStatus,
                  amountReceived: response.payment.amountReceived,
                  balanceDue: response.payment.balanceDue,
                  paymentUpdatedAt: response.payment.paymentUpdatedAt,
                }
              : item,
          ),
        );
        this.showNotice('success', response.message);
        this.loadOverview();
      },
      error: (error) => {
        this.paymentUpdating.set('');
        this.showNotice('error', getApiError(error));
      },
    });
  }

  protected resendOrderWhatsApp(order: AdminOrder) {
    if (this.whatsappSending()) return;

    this.whatsappSending.set(order._id);
    this.adminService.resendOrderWhatsApp(order._id).subscribe({
      next: (response) => {
        this.whatsappSending.set('');
        this.adminOrders.update((orders) =>
          orders.map((item) =>
            item._id === order._id
              ? {
                  ...item,
                  whatsappStatus: response.whatsappStatus,
                  whatsappAttempts: response.whatsappAttempts,
                  whatsappError: '',
                }
              : item,
          ),
        );
        this.showNotice('success', response.message);
      },
      error: (error) => {
        this.whatsappSending.set('');
        this.showNotice('error', getApiError(error));
        this.loadOrders();
      },
    });
  }

  protected paymentStatusLabel(status: string): string {
    if (status === 'PAGADO') return 'Pagado';
    if (status === 'CANCELADO') return 'Cancelado';
    return 'Pendiente';
  }

  protected paymentStatusClass(status: string): string {
    const key = status === 'PAGADO' ? 'pagado' : status === 'CANCELADO' ? 'cancelado' : 'pendiente';
    return `status-pill status-pill--${key}`;
  }

  protected whatsappStatusLabel(status: string): string {
    if (status === 'sent') return 'Enviado';
    if (status === 'failed') return 'Falló el envío';
    if (status === 'redirect') return 'Pendiente de redirección';
    if (status === 'not_configured') return 'No configurado';
    return 'Sin registro';
  }

  protected itemSubtotal(item: { price: number; qty: number }): number {
    return Math.max(0, Math.round(Number(item.price) || 0)) * Math.max(1, Number(item.qty) || 1);
  }

  protected receiptUrl(order: AdminOrder): string {
    return order.receiptToken ? `/recibo/${order.receiptToken}` : '';
  }

  protected orderStatusLabel(status: string): string {
    return this.orderStatuses.find((item) => item.value === status)?.label || 'Pendiente';
  }

  protected orderStatusClass(status: string): string {
    return `status-pill status-pill--${status || 'nuevo'}`;
  }

  protected orderProducts(order: { items?: { name: string; qty: number }[] }): string {
    if (!order.items?.length) return 'Sin productos detallados';

    const items = order.items
      .slice(0, 3)
      .map((item) => `${item.qty}× ${item.name}`)
      .join(', ');
    const extra = order.items.length - 3;

    return extra > 0 ? `${items} +${extra} más` : items;
  }

  protected loadUsers() {
    this.usersLoading.set(true);
    this.adminService.users().subscribe({
      next: (response) => {
        this.users.set(response.users);
        this.usersLoading.set(false);
      },
      error: (error) => {
        this.usersLoading.set(false);
        this.showNotice('error', getApiError(error));
      },
    });
  }

  protected toggleUserRole(user: AdminUser) {
    const role = user.role === 'admin' ? 'customer' : 'admin';

    this.userRoleSaving.set(user.id);
    this.adminService
      .updateUserRole(user.id, role)
      .pipe(finalize(() => this.userRoleSaving.set('')))
      .subscribe({
        next: (response) => {
          this.users.update((users) =>
            users.map((item) =>
              item.id === response.user.id ? response.user : item,
            ),
          );
          this.showNotice('success', response.message);
        },
        error: (error) => this.showNotice('error', getApiError(error)),
      });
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

  protected orderTypeLabel(order: AdminOrder): string {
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
    this.productFormOpen.set(true);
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
    this.productFormOpen.set(false);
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

  protected openProductForm() {
    this.productFormOpen.set(true);
    window.setTimeout(() => this.focusForm(), 40);
  }

  protected toggleProductForm() {
    if (this.productFormOpen()) {
      this.cancelEdit();
      return;
    }

    this.openProductForm();
  }

  protected clearProductFilters() {
    this.productSearch.set('');
    this.productCategory.set('todos');
    this.productSort.set('relevancia');
  }

  protected productStockLabel(product: Product): string {
    if (!product.stockEnabled) return 'Sin control';

    const stock = Math.max(0, Number(product.stock ?? 0));
    if (stock <= 0) return 'Agotado';

    const threshold = Math.max(0, Number(product.lowStockThreshold ?? 5));
    if (stock <= threshold) return `Bajo · ${stock}`;

    return `${stock} disponibles`;
  }

  protected productStockClass(product: Product): string {
    if (!product.stockEnabled) return 'product-stock product-stock--off';

    const stock = Math.max(0, Number(product.stock ?? 0));
    if (stock <= 0) return 'product-stock product-stock--out';

    const threshold = Math.max(0, Number(product.lowStockThreshold ?? 5));
    if (stock <= threshold) return 'product-stock product-stock--low';

    return 'product-stock product-stock--ok';
  }

  protected productCustomizationCount(product: Product): number {
    return (product.customizationGroups ?? []).reduce(
      (sum, group) => sum + group.options.length,
      0,
    );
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
    this.auth.logout('/cuenta/login');
  }

  protected showNotice(type: NoticeType, text: string) {
    this.notice.set({ type, text });

    if (this.noticeTimer) {
      clearTimeout(this.noticeTimer);
    }

    this.noticeTimer = setTimeout(() => this.notice.set(null), 4500);
  }

  private applyDeliverySettings(settings: DeliverySettings) {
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
