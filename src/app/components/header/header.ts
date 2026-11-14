import { Component, ChangeDetectionStrategy, DestroyRef, inject, output, signal, computed, effect } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ReactiveFormsModule, FormControl, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../services/auth.service';
import { ErpStateService } from '../../services/erp-state.service';
import { KeyboardShortcutsService } from '../../services/keyboard-shortcuts.service';
import { User, CriticalAuditNotification, CriticalAuditCategory } from '../../models/erp.models';
import { DecimalPipe } from '@angular/common';
import { ApiService } from '../../services/api.service';
import { interval } from 'rxjs';

@Component({
  selector: 'app-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule, ReactiveFormsModule, DecimalPipe],
  template: `
    <header class="h-16 bg-[#0f172a] text-slate-200 border-b border-slate-800 px-4 sm:px-8 flex items-center justify-between sticky top-0 z-30 shadow-md select-none">
      
      <!-- Brand & Title -->
      <div class="flex items-center space-x-3">
        

        <div class="flex items-center space-x-3">
          <div class="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center font-bold text-white text-lg shadow-sm">
            4
          </div>
          <div>
            <div class="flex items-center space-x-2">
              <span class="font-bold text-white tracking-tight text-base leading-none">Helameb <span class="text-blue-400">ERP</span></span>
              
              <!-- Company Plan Button / Trigger -->
              <button 
                (click)="openCompanyProfile.emit()"
                title="Configuración de Empresa & Planes SaaS (Click para gestionar)"
                class="hidden md:flex items-center space-x-1 px-2 py-0.5 rounded-md border text-[10px] font-bold font-mono transition-all cursor-pointer shadow-2xs"
                [class]="stateService.isBasePlan() 
                  ? 'bg-blue-950/80 text-blue-300 border-blue-600 hover:bg-blue-900' 
                  : 'bg-emerald-950/80 text-emerald-300 border-emerald-600 hover:bg-emerald-900'">
                <mat-icon class="text-[12px]">{{ stateService.isBasePlan() ? 'storefront' : 'verified' }}</mat-icon>
                <span>{{ stateService.isBasePlan() ? 'PLAN BASE' : 'PLAN FULL' }}</span>
              </button>
              <!-- Mobile hamburger toggle -->
              <button
                id="btn-mobile-menu"
                (click)="stateService.toggleMobileSidebar()"
                class="lg:hidden p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                aria-label="Abrir menú">
                <mat-icon>menu</mat-icon>
              </button>

              <!-- Desktop Pin/Unpin or Collapse button -->
              <button
                id="btn-toggle-sidebar"
                (click)="stateService.toggleSidebarCollapse()"
                class="hidden lg:flex p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
                [title]="stateService.sidebarOpen() ? 'Colapsar menú lateral' : 'Expandir menú lateral'">
                <mat-icon>{{ stateService.sidebarOpen() ? 'menu_open' : 'menu' }}</mat-icon>
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Quick Metrics, BCV Ticker, Cash Status, Command Palette, Notification Center & Role Switcher -->
      <div class="flex items-center space-x-2 sm:space-x-3">
        
        
        <!-- Command Palette Trigger Chip -->
        <button 
          (click)="shortcutService.showPalette.set(true)"
          title="Abrir Paleta de Comandos y Atajos (Ctrl + K)"
          class="hidden lg:flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-slate-800/90 hover:bg-slate-700/90 border border-slate-700 hover:border-slate-600 text-slate-200 hover:text-white transition-all cursor-pointer shadow-2xs">
          <mat-icon class="text-base text-blue-400">search</mat-icon>
          <span class="text-xs font-semibold">Atajos</span>
          <kbd class="px-1.5 py-0.5 bg-slate-900 border border-slate-700 text-slate-300 font-mono text-[10px] font-bold rounded shadow-2xs">
            Ctrl+K
          </kbd>
        </button>

        <!-- BCV Ticker & Control Modal Button -->
        <button 
          (click)="showBcvModal.set(true)"
          class="flex items-center space-x-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-slate-800/90 hover:bg-slate-700/90 border border-slate-700 hover:border-slate-600 text-slate-200 transition-all cursor-pointer">
          <mat-icon class="text-base text-emerald-400">currency_exchange</mat-icon>
          <div class="text-left leading-tight hidden xs:block">
            <span class="text-[10px] uppercase font-bold text-slate-400 block">Tasa Oficial</span>
            <span class="text-xs font-mono font-bold text-emerald-400">
              Bs. {{ (dayilyExchangeRate().usdRate) | number:'1.2-2' }}
            </span>
          </div>
          <span class="text-[9px] px-1.5 py-0.5 rounded font-mono font-bold"
            [class]="dayilyExchangeRate().origin === 'API_BCV' ? 'bg-emerald-950 text-emerald-300 border border-emerald-700/60' : 'bg-amber-950 text-amber-300 border border-amber-700/60'">
            {{ dayilyExchangeRate().origin === 'API_BCV' ? 'BCV' : 'MAN' }}
          </span>
        </button>

        <!-- Architecture Ficha Técnica Shortcut -->
        <!-- <button 
          (click)="openArchitecture.emit()"
          class="hidden md:flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-200 hover:text-white text-xs font-semibold transition-all border border-slate-700 cursor-pointer">
          <mat-icon class="text-blue-400 text-base">architecture</mat-icon>
          <span>Ficha Técnica</span>
        </button> -->

        <!-- Cash Register Status Button -->
        <button 
          (click)="openCash.emit()"
          class="flex items-center space-x-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer"
          [class]="stateService.activeCashSession().status === 'ABIERTA' ? 'bg-emerald-950/80 text-emerald-300 border-emerald-700/70 hover:bg-emerald-900/60' : 'bg-amber-950/80 text-amber-300 border-amber-700/70 hover:bg-amber-900/60'">
          <span class="w-2 h-2 rounded-full" [class]="stateService.activeCashSession().status === 'ABIERTA' ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'"></span>
          <span class="hidden sm:inline font-semibold">Caja:</span>
          <span class="font-bold">{{ stateService.activeCashSession().status }}</span>
        </button>

        <!-- ========================================================= -->
        <!-- NOTIFICATION CENTER: EVENTOS CRÍTICOS DE AUDITORÍA -->
        <!-- ========================================================= -->
        <div class="relative">
          <button 
            (click)="toggleNotifDropdown()"
            title="Centro de Notificaciones & Auditoría Crítica"
            class="relative p-2 rounded-xl border transition-all cursor-pointer flex items-center justify-center"
            [class]="stateService.hasUnreadCriticalAudits() 
              ? 'bg-rose-950/80 border-rose-700 text-rose-300 hover:bg-rose-900/70 shadow-xs' 
              : 'bg-slate-800/90 border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white'">
            
            <mat-icon class="text-xl">notifications</mat-icon>
            
            @if (stateService.hasUnreadCriticalAudits()) {
              <span class="absolute -top-1 -right-1 flex h-4.5 w-4.5">
                <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                <span class="relative inline-flex rounded-full h-4.5 w-4.5 bg-rose-600 text-[10px] font-bold text-white items-center justify-center shadow-xs">
                  {{ stateService.unreadCriticalAuditCount() }}
                </span>
              </span>
            }
          </button>

          <!-- Dropdown Popover -->
          @if (showNotifDropdown()) {
            <div 
              class="absolute right-0 mt-2 w-80 sm:w-96 md:w-[420px] bg-white rounded-2xl shadow-2xl border border-slate-200 z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
              
              <!-- Header Bar -->
              <div class="px-4 py-3 bg-slate-900 text-white flex items-center justify-between">
                <div class="flex items-center space-x-2">
                  <span class="p-1 rounded-lg bg-rose-500/20 text-rose-400">
                    <mat-icon class="text-base">security_update_warning</mat-icon>
                  </span>
                  <div>
                    <h3 class="font-bold text-xs">Alertas Críticas de Auditoría</h3>
                    <p class="text-[10px] text-slate-400">Precios base, mermas y ajustes manuales</p>
                  </div>
                </div>

                <div class="flex items-center space-x-1">
                  @if (stateService.hasUnreadCriticalAudits()) {
                    <button 
                      (click)="markAllAsRead()"
                      title="Marcar todas como leídas"
                      class="px-2 py-1 bg-white/10 hover:bg-white/20 rounded-lg text-[10px] font-semibold text-slate-200 transition-colors cursor-pointer">
                      Leídas
                    </button>
                  }
                  <button 
                    (click)="showNotifDropdown.set(false)" 
                    class="text-slate-400 hover:text-white p-1 cursor-pointer">
                    <mat-icon class="text-sm">close</mat-icon>
                  </button>
                </div>
              </div>

              <!-- Filter Tabs -->
              <div class="px-3 py-2 bg-slate-50 border-b border-slate-100 flex items-center justify-between text-[11px]">
                <div class="flex items-center space-x-1">
                  <button 
                    (click)="notifFilter.set('ALL')"
                    class="px-2 py-0.5 rounded-md font-semibold transition-colors cursor-pointer"
                    [class]="notifFilter() === 'ALL' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-200'">
                    Todas ({{ stateService.criticalAuditNotifications().length }})
                  </button>
                  <button 
                    (click)="notifFilter.set('PRICE_CHANGE')"
                    class="px-2 py-0.5 rounded-md font-semibold transition-colors cursor-pointer flex items-center space-x-1"
                    [class]="notifFilter() === 'PRICE_CHANGE' ? 'bg-amber-600 text-white' : 'text-slate-600 hover:bg-slate-200'">
                    <span>Precios</span>
                  </button>
                  <button 
                    (click)="notifFilter.set('STOCK_MANUAL')"
                    class="px-2 py-0.5 rounded-md font-semibold transition-colors cursor-pointer flex items-center space-x-1"
                    [class]="notifFilter() === 'STOCK_MANUAL' ? 'bg-sky-700 text-white' : 'text-slate-600 hover:bg-slate-200'">
                    <span>Stock</span>
                  </button>
                  <button 
                    (click)="notifFilter.set('UNREAD')"
                    class="px-2 py-0.5 rounded-md font-semibold transition-colors cursor-pointer"
                    [class]="notifFilter() === 'UNREAD' ? 'bg-rose-600 text-white' : 'text-slate-600 hover:bg-slate-200'">
                    No Leídas ({{ stateService.unreadCriticalAuditCount() }})
                  </button>
                </div>
              </div>

              <!-- Notifications List -->
              <div class="max-h-[380px] overflow-y-auto divide-y divide-slate-100">
                @for (item of filteredNotifications(); track item.id) {
                  <div 
                    class="p-3.5 hover:bg-slate-50/80 transition-colors relative text-xs"
                    [class.bg-rose-50/30]="!item.isRead">
                    
                    <div class="flex items-start justify-between gap-2">
                      
                      <!-- Category & Severity Badge -->
                      <div class="flex items-center space-x-1.5 flex-wrap">
                        <span class="px-2 py-0.5 rounded-md text-[10px] font-bold border flex items-center space-x-1"
                          [class]="getCategoryBadgeClass(item.category)">
                          <mat-icon class="text-[12px]">{{ getCategoryIcon(item.category) }}</mat-icon>
                          <span>{{ getCategoryLabel(item.category) }}</span>
                        </span>

                        @if (item.severity === 'CRITICAL') {
                          <span class="px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase bg-rose-600 text-white animate-pulse">
                            CRÍTICO
                          </span>
                        }
                      </div>

                      <!-- Timestamp & Unread Dot -->
                      <div class="flex items-center space-x-1.5 shrink-0">
                        <span class="text-[10px] text-slate-400 font-mono">{{ item.createdAt }}</span>
                        @if (!item.isRead) {
                          <span class="w-2 h-2 rounded-full bg-rose-600"></span>
                        }
                      </div>
                    </div>

                    <!-- Title & Message -->
                    <p class="font-bold text-slate-900 mt-1.5 text-xs">{{ item.title }}</p>
                    <p class="text-[11px] text-slate-600 mt-0.5 leading-snug">{{ item.message }}</p>

                    <!-- Formatted Diff Highlight Box -->
                    @if (item.details.diffSummary) {
                      <div class="mt-2 p-2 bg-slate-900 text-emerald-400 rounded-xl font-mono text-[11px] border border-slate-800 flex items-center justify-between">
                        <span class="truncate">{{ item.details.diffSummary }}</span>
                        @if (item.details.supportDocument) {
                          <span class="text-[9px] text-amber-300 font-sans font-bold uppercase ml-2 shrink-0 bg-amber-400/10 px-1.5 py-0.5 rounded border border-amber-400/30">
                            Doc: {{ item.details.supportDocument }}
                          </span>
                        }
                      </div>
                    }

                    <!-- Footer Info & Actions -->
                    <div class="mt-2.5 flex items-center justify-between text-[10px] text-slate-500">
                      <div class="flex items-center space-x-1">
                        <mat-icon class="text-xs text-slate-400">person</mat-icon>
                        <span class="font-medium text-slate-700">{{ item.details.user }}</span>
                        <span class="text-slate-400">({{ item.details.role }})</span>
                      </div>

                      <div class="flex items-center space-x-1">
                        <button 
                          (click)="openDetailModal(item)"
                          class="px-2 py-0.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold rounded text-[10px] transition-colors cursor-pointer flex items-center space-x-0.5">
                          <mat-icon class="text-xs">visibility</mat-icon>
                          <span>Detalle</span>
                        </button>
                        
                        @if (!item.isRead) {
                          <button 
                            (click)="markAsRead(item.id, $event)"
                            class="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded text-[10px] transition-colors cursor-pointer">
                            Leída
                          </button>
                        }
                      </div>
                    </div>

                  </div>
                } @empty {
                  <div class="p-8 text-center text-slate-400 space-y-1">
                    <mat-icon class="text-3xl text-slate-300">verified_user</mat-icon>
                    <p class="font-semibold text-xs text-slate-600">Sin Alertas Críticas</p>
                    <p class="text-[11px]">No hay eventos pendientes bajo este filtro.</p>
                  </div>
                }
              </div>

              <!-- Footer Section -->
              <div class="p-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs">
                <span class="text-[11px] text-slate-500 font-medium">Trazabilidad NestJS &#64;AuditInterceptor</span>
                <button 
                  (click)="goToAuditLog()"
                  class="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold flex items-center space-x-1 cursor-pointer">
                  <mat-icon class="text-xs">shield</mat-icon>
                  <span>Ver Bitácora Completa</span>
                </button>
              </div>

            </div>
          }
        </div>

        <!-- User Role Switcher Dropdown -->
        <div class="relative">
          <button 
            (click)="showUserDropdown.set(!showUserDropdown())"
            class="flex items-center space-x-2.5 p-1 sm:px-2.5 sm:py-1.5 rounded-xl hover:bg-slate-800 transition-colors border border-transparent hover:border-slate-700 cursor-pointer">
            <img 
              [src]="authService.currentUser().avatarUrl ?? ''" 
              [alt]="authService.currentUser().name"
              referrerpolicy="no-referrer"
              class="w-7 h-7 rounded-full object-cover ring-1 ring-slate-600" />
            <div class="text-left hidden sm:block">
              <p class="text-xs font-semibold text-white leading-tight truncate max-w-[120px]">{{ authService.currentUser().name }}</p>
              <p class="text-[10px] text-slate-400 leading-none mt-0.5">{{ authService.currentRoleConfig().name }}</p>
            </div>
            <mat-icon class="text-slate-400 text-base">expand_more</mat-icon>
          </button>

          @if (showUserDropdown()) {
            <div 
              class="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-xl border border-slate-200 py-2 z-50 animate-in fade-in zoom-in-95 duration-150 text-slate-800">
              <div class="px-4 py-2 border-b border-slate-100">
                <p class="text-xs font-bold uppercase text-slate-400 tracking-wider">Sesión actual</p>
                <p class="text-xs text-slate-600 mt-0.5">{{ authService.currentUser().email }}</p>
              </div>

              <div class="p-2 border-t border-slate-100 bg-slate-50 space-y-1">
                <input #avatarInput type="file" accept="image/png,image/jpeg,image/webp" class="hidden" (change)="onAvatarSelected($event)" />
                <button
                  (click)="avatarInput.click()"
                  [disabled]="isUploadingAvatar()"
                  class="w-full px-3 py-2 rounded-xl text-slate-700 hover:bg-sky-50 hover:text-sky-700 disabled:opacity-50 font-semibold text-xs flex items-center justify-between transition-colors cursor-pointer">
                  <div class="flex items-center space-x-2">
                    <mat-icon class="text-base text-sky-600">add_a_photo</mat-icon>
                    <span>{{ isUploadingAvatar() ? 'Actualizando avatar...' : 'Agregar Avatar' }}</span>
                  </div>
                  <mat-icon class="text-sm">upload</mat-icon>
                </button>

                <button 
                  (click)="openChangePassword()"
                  class="w-full px-3 py-2 rounded-xl text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 font-semibold text-xs flex items-center justify-between transition-colors cursor-pointer">
                  <div class="flex items-center space-x-2">
                    <mat-icon class="text-base text-indigo-600">lock_reset</mat-icon>
                    <span>Cambiar Mi Contraseña</span>
                  </div>
                  @if (authService.currentUser().mustChangePassword) {
                    <span class="px-1.5 py-0.5 rounded-full text-[9px] bg-amber-100 text-amber-800 font-bold">Temporal</span>
                  }
                </button>

                <button 
                  (click)="logout()"
                  class="w-full px-3 py-2 rounded-xl text-rose-700 hover:bg-rose-50 font-semibold text-xs flex items-center justify-between transition-colors cursor-pointer">
                  <div class="flex items-center space-x-2">
                    <mat-icon class="text-base text-rose-600">logout</mat-icon>
                    <span>Cerrar Sesión (Ir al Login)</span>
                  </div>
                  <mat-icon class="text-sm">arrow_forward</mat-icon>
                </button>
                <div class="px-2 text-[10px] text-slate-400 flex items-center justify-between">
                  <span>Token JWT: Cifrado HS256</span>
                  <span class="font-mono">Helameb Auth</span>
                </div>
              </div>
            </div>
          }
        </div>

      </div>

    </header>

    <!-- ========================================================= -->
    <!-- MODAL: GESTIÓN DE TASAS DE CAMBIO (BCV / MANUAL) -->
    <!-- ========================================================= -->
    @if (showBcvModal()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
        <div class="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
          
          <div class="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
            <div class="flex items-center space-x-2">
              <mat-icon class="text-emerald-400">currency_exchange</mat-icon>
              <div>
                <h3 class="font-semibold text-sm">Control de Tasas de Cambio</h3>
                <p class="text-[11px] text-slate-300">Banco Central de Venezuela (BCV) & Ajuste Manual</p>
              </div>
            </div>
            <button (click)="showBcvModal.set(false)" class="text-slate-400 hover:text-white cursor-pointer">
              <mat-icon>close</mat-icon>
            </button>
          </div>

          <div class="p-6 space-y-4 text-xs">
            
            <!-- Current Rates Display -->
            <div class="grid grid-cols-2 gap-3">
              <div class="p-3 bg-emerald-50 rounded-xl border border-emerald-200">
                <span class="text-[10px] uppercase font-bold text-emerald-800 block mb-0.5">Dólar Oficial (USD)</span>
                <p class="text-lg font-mono font-bold text-emerald-950">Bs. {{ dayilyExchangeRate().usdRate | number:'1.2-2' }}</p>
                <span class="text-[10px] text-emerald-700">Origen: {{ dayilyExchangeRate().origin }}</span>
              </div>

              <div class="p-3 bg-indigo-50 rounded-xl border border-indigo-200">
                <span class="text-[10px] uppercase font-bold text-indigo-800 block mb-0.5">Euro Oficial (EUR)</span>
                <p class="text-lg font-mono font-bold text-indigo-950">Bs. {{ dayilyExchangeRate().eurRate | number:'1.2-2' }}</p>
                <span class="text-[10px] text-indigo-700">Tasa Cruzada EUR/USD</span>
              </div>
            </div>

            <!-- Auto Sync Button -->
            <div class="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
              <div>
                <p class="font-bold text-slate-800">Sincronización Automática API BCV</p>
                <p class="text-[10px] text-slate-500">Última actualización: {{ stateService.bcvState().lastSync }}</p>
              </div>
              <button 
                (click)="syncBcv()" 
                [disabled]="isSyncing()"
                class="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg font-semibold flex items-center space-x-1 cursor-pointer">
                <mat-icon class="text-sm" [class.animate-spin]="isSyncing()">sync</mat-icon>
                <span>{{ isSyncing() ? 'Sincronizando...' : 'Consultar API' }}</span>
              </button>
            </div>

            <!-- Manual Override -->
            <div class="space-y-2 pt-2 border-t border-slate-100">
              <span class="font-bold text-slate-800 block">Ajuste Manual de Tasas (Bs.)</span>
              <div class="grid grid-cols-2 gap-3">
                <label class="block">
                  <span class="text-[10px] uppercase font-bold text-emerald-800 block mb-1">Dólar (Bs. / USD)</span>
                  <input 
                    type="number" 
                    step="0.01" 
                    [formControl]="manualRateCtrl"
                    placeholder="Ej: 36.80" 
                    class="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono text-slate-900 font-bold" />
                </label>
                <label class="block">
                  <span class="text-[10px] uppercase font-bold text-indigo-800 block mb-1">Euro (Bs. / EUR)</span>
                  <input 
                    type="number" 
                    step="0.01" 
                    [formControl]="manualEurRateCtrl"
                    placeholder="Ej: 40.10" 
                    class="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono text-slate-900 font-bold" />
                </label>
              </div>
              <button 
                (click)="applyManualRate()" 
                [disabled]="manualRateCtrl.invalid || manualEurRateCtrl.invalid"
                class="w-full px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white rounded-xl font-semibold cursor-pointer">
                Fijar Tasas
              </button>
              <p class="text-[10px] text-slate-500 font-mono">
                Se guardará: USD Bs. {{ manualRateCtrl.value | number:'1.2-2' }} · EUR Bs. {{ manualEurRateCtrl.value | number:'1.2-2' }}
              </p>
              <p class="text-[10px] text-slate-400">
                Al fijar manualmente, todas las operaciones de Punto de Venta, facturación y presupuestos usarán este valor como referencia legal.
              </p>
            </div>

          </div>

          <div class="px-6 py-3 bg-slate-50 border-t border-slate-200 flex justify-end">
            <button 
              (click)="showBcvModal.set(false)" 
              class="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl font-semibold cursor-pointer">
              Cerrar
            </button>
          </div>

        </div>
      </div>
    }

    <!-- ========================================================= -->
    <!-- MODAL: DETALLE DE EVENTO CRÍTICO DE AUDITORÍA -->
    <!-- ========================================================= -->
    @if (selectedNotificationForDetail(); as notif) {
      <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
        <div class="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
          
          <div class="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
            <div class="flex items-center space-x-2">
              <span class="p-1.5 rounded-lg bg-rose-500/20 text-rose-400">
                <mat-icon>verified_user</mat-icon>
              </span>
              <div>
                <h3 class="font-bold text-sm">Inspección de Evento Crítico</h3>
                <p class="text-[11px] text-slate-400">Folio: {{ notif.id }} • {{ notif.createdAt }}</p>
              </div>
            </div>
            <button (click)="selectedNotificationForDetail.set(null)" class="text-slate-400 hover:text-white cursor-pointer">
              <mat-icon>close</mat-icon>
            </button>
          </div>

          <div class="p-6 space-y-4 text-xs">
            
            <div class="flex items-center justify-between">
              <span class="px-2.5 py-1 rounded-lg text-xs font-bold border" [class]="getCategoryBadgeClass(notif.category)">
                {{ getCategoryLabel(notif.category) }}
              </span>
              <span class="text-[11px] text-slate-500 font-mono">Severidad: <strong class="text-rose-600 font-bold uppercase">{{ notif.severity }}</strong></span>
            </div>

            <div class="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
              <p class="font-bold text-slate-900 text-sm">{{ notif.title }}</p>
              <p class="text-slate-700 leading-relaxed">{{ notif.message }}</p>
            </div>

            <!-- Detailed Grid Info -->
            <div class="grid grid-cols-2 gap-3">
              @if (notif.details.oldValue) {
                <div class="p-3 bg-rose-50/60 rounded-xl border border-rose-100 space-y-1">
                  <span class="text-[10px] font-bold uppercase text-rose-800 block">Estado Previo</span>
                  <p class="font-mono text-xs font-semibold text-rose-950">{{ notif.details.oldValue }}</p>
                </div>
              }

              @if (notif.details.newValue) {
                <div class="p-3 bg-emerald-50/60 rounded-xl border border-emerald-100 space-y-1">
                  <span class="text-[10px] font-bold uppercase text-emerald-800 block">Nuevo Estado Auditado</span>
                  <p class="font-mono text-xs font-semibold text-emerald-950">{{ notif.details.newValue }}</p>
                </div>
              }
            </div>

            @if (notif.details.supportDocument || notif.details.justification) {
              <div class="p-3 bg-amber-50 rounded-xl border border-amber-200 space-y-1">
                @if (notif.details.supportDocument) {
                  <p class="font-bold text-amber-950">
                    Documento de Soporte: <span class="font-mono text-amber-900 underline">{{ notif.details.supportDocument }}</span>
                  </p>
                }
                @if (notif.details.justification) {
                  <p class="text-slate-700 mt-1">
                    <strong>Motivo / Justificación:</strong> {{ notif.details.justification }}
                  </p>
                }
              </div>
            }

            <div class="p-3 bg-slate-100 rounded-xl text-[11px] text-slate-600 flex items-center justify-between">
              <div>
                <p><strong>Ejecutor:</strong> {{ notif.details.user }} ({{ notif.details.role }})</p>
                <p class="text-[10px] text-slate-400">Timestamp: {{ notif.createdAt }}</p>
              </div>
              <span class="font-mono text-[10px] px-2 py-0.5 bg-white rounded border border-slate-300">
                Inmutable ACID
              </span>
            </div>

          </div>

          <div class="px-6 py-3 bg-slate-50 border-t border-slate-200 flex justify-between items-center">
            <button 
              (click)="goToAuditLog(); selectedNotificationForDetail.set(null)" 
              class="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold rounded-xl text-xs flex items-center space-x-1 cursor-pointer">
              <mat-icon class="text-xs">shield</mat-icon>
              <span>Abrir en Bitácora</span>
            </button>

            <button 
              (click)="selectedNotificationForDetail.set(null)" 
              class="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-semibold text-xs cursor-pointer">
              Cerrar
            </button>
          </div>

        </div>
      </div>
    }
  `
})
export class HeaderComponent {
  private destroyRef = inject(DestroyRef);
  authService = inject(AuthService);
  stateService = inject(ErpStateService);
  shortcutService = inject(KeyboardShortcutsService);
  apiService = inject(ApiService);


  dayilyExchangeRate = computed(() => this.stateService.bcvState())

  showUserDropdown = signal<boolean>(false);
  showBcvModal = signal<boolean>(false);
  showNotifDropdown = signal<boolean>(false);
  isSyncing = signal<boolean>(false);
  isUploadingAvatar = signal<boolean>(false);

  selectedNotificationForDetail = signal<CriticalAuditNotification | null>(null);
  notifFilter = signal<'ALL' | 'PRICE_CHANGE' | 'STOCK_MANUAL' | 'UNREAD'>('ALL');

  manualRateCtrl = new FormControl(this.stateService.bcvState().usdRate, [Validators.required, Validators.min(0.01)]);
  manualEurRateCtrl = new FormControl(this.stateService.bcvState().eurRate, [Validators.required, Validators.min(0.01)]);

  toggleSidebar = output<void>();
  openArchitecture = output<void>();
  openCash = output<void>();
  openAudit = output<void>();
  openCompanyProfile = output<void>();

  constructor() {
    this.stateService.loadCriticalAuditNotifications();
    interval(30_000)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.stateService.loadCriticalAuditNotifications(false));
    effect(() => {
      const action = this.shortcutService.lastExecutedAction();
      if (action?.actionId === 'OPEN_BCV_MODAL') {
        this.showBcvModal.set(true);
      }
    });
  }

  filteredNotifications = computed(() => {
    const list = this.stateService.criticalAuditNotifications();
    const filter = this.notifFilter();

    if (filter === 'UNREAD') {
      return list.filter(n => !n.isRead);
    }
    if (filter === 'PRICE_CHANGE') {
      return list.filter(n => n.category === 'PRICE_CHANGE');
    }
    if (filter === 'STOCK_MANUAL') {
      return list.filter(n => n.category === 'MANUAL_STOCK_ADJUSTMENT');
    }
    return list;
  });

  toggleNotifDropdown() {
    this.showNotifDropdown.set(!this.showNotifDropdown());
    if (this.showNotifDropdown()) {
      this.showUserDropdown.set(false);
      this.stateService.loadCriticalAuditNotifications();
    }
  }

  markAsRead(id: string, event?: Event) {
    if (event) {
      event.stopPropagation();
    }
    this.stateService.markAuditNotificationAsRead(id);
  }

  markAllAsRead() {
    this.stateService.markAllAuditNotificationsAsRead();
  }

  openDetailModal(notif: CriticalAuditNotification) {
    this.stateService.markAuditNotificationAsRead(notif.id);
    this.selectedNotificationForDetail.set(notif);
    this.showNotifDropdown.set(false);
  }

  goToAuditLog() {
    this.showNotifDropdown.set(false);
    this.openAudit.emit();
  }

  selectUser(user: User) {
    this.authService.switchUser(user);
    this.showUserDropdown.set(false);
  }

  logout() {
    this.showUserDropdown.set(false);
    this.authService.logout();
  }

  syncBcv() {
    this.isSyncing.set(true);
    this.stateService.syncBcvRates().subscribe({
      next: (rate) => {
        this.isSyncing.set(false);
        if (rate && rate.usdRate) {
          this.manualRateCtrl.setValue(Number(rate.usdRate));
          this.manualEurRateCtrl.setValue(Number(rate.eurRate));
        }
      },
      error: () => {
        this.isSyncing.set(false);
      }
    });
  }

  applyManualRate() {
    const usd = Number(this.manualRateCtrl.value);
    const eur = Number(this.manualEurRateCtrl.value);
    if (usd > 0 && eur > 0) {
      this.stateService.setManualExchangeRate(usd, eur);
      this.showBcvModal.set(false);
    }
  }

  getRoleName(role: string): string {
    switch (role) {
      case 'ADMIN': return 'Super Administrador';
      case 'OPERATIONS_MANAGER': return 'Gerente de Operaciones';
      case 'CASHIER_SELLER': return 'Cajero / Vendedor';
      case 'WAREHOUSE_KEEPER': return 'Jefe de Almacén';
      case 'AUDITOR': return 'Auditor Contable';
      default: return role;
    }
  }

  getRoleBadgeClass(role: string): string {
    switch (role) {
      case 'ADMIN': return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'OPERATIONS_MANAGER': return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'CASHIER_SELLER': return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'WAREHOUSE_KEEPER': return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'AUDITOR': return 'bg-slate-100 text-slate-700 border-slate-300';
      default: return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  }

  getCategoryLabel(category: CriticalAuditCategory): string {
    switch (category) {
      case 'PRICE_CHANGE': return 'Precio Base';
      case 'MANUAL_STOCK_ADJUSTMENT': return 'Stock Manual';
      case 'INVOICE_CANCEL': return 'Anulación';
      case 'DB_RESTORE': return 'Restauración BD';
      case 'SECURITY_ROLE': return 'Seguridad';
      default: return category;
    }
  }

  getCategoryBadgeClass(category: CriticalAuditCategory): string {
    switch (category) {
      case 'PRICE_CHANGE': return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'MANUAL_STOCK_ADJUSTMENT': return 'bg-sky-50 text-sky-800 border-sky-200';
      case 'INVOICE_CANCEL': return 'bg-rose-50 text-rose-800 border-rose-200';
      case 'DB_RESTORE': return 'bg-purple-50 text-purple-800 border-purple-200';
      default: return 'bg-slate-50 text-slate-800 border-slate-200';
    }
  }

  openChangePassword(): void {
    this.showUserDropdown.set(false);
    this.authService.openChangePasswordModal();
  }

  onAvatarSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      this.stateService.notify('warning', 'Archivo demasiado grande', 'Seleccione una imagen de hasta 2 MB.');
      return;
    }

    this.isUploadingAvatar.set(true);
    void this.readAvatarAsDataUrl(file).then(avatarUrl => {
      this.authService.updateCurrentUserAvatar(avatarUrl).subscribe({
        next: () => {
          this.isUploadingAvatar.set(false);
          this.stateService.notify('success', 'Avatar actualizado', 'La imagen de perfil se guardó en la cuenta.');
        },
        error: () => {
          this.isUploadingAvatar.set(false);
          this.stateService.notify('error', 'No fue posible actualizar el avatar', 'Verifique la imagen e intente nuevamente.');
        }
      });
    }).catch(() => {
      this.isUploadingAvatar.set(false);
      this.stateService.notify('error', 'No fue posible actualizar el avatar', 'Verifique la imagen e intente nuevamente.');
    });
  }

  private readAvatarAsDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('No fue posible leer la imagen'));
      reader.onload = () => {
        const dataUrl = reader.result;
        if (typeof dataUrl !== 'string') {
          reject(new Error('No fue posible leer la imagen'));
          return;
        }
        const image = new Image();
        image.onload = () => {
          const maxSize = 256;
          const scale = Math.min(maxSize / image.width, maxSize / image.height, 1);
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(image.width * scale));
          canvas.height = Math.max(1, Math.round(image.height * scale));
          const context = canvas.getContext('2d');
          if (!context) {
            resolve(dataUrl);
            return;
          }
          context.drawImage(image, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', 0.85));
        };
        image.onerror = () => reject(new Error('La imagen no es válida'));
        image.src = dataUrl;
      };
      reader.readAsDataURL(file);
    });
  }

  getCategoryIcon(category: CriticalAuditCategory): string {
    switch (category) {
      case 'PRICE_CHANGE': return 'price_change';
      case 'MANUAL_STOCK_ADJUSTMENT': return 'inventory_2';
      case 'INVOICE_CANCEL': return 'cancel';
      case 'DB_RESTORE': return 'settings_backup_restore';
      default: return 'warning';
    }
  }
}
