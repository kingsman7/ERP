import { Component, ChangeDetectionStrategy, input, output, inject, OnDestroy, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { Invoice, PaymentRecord } from '../../models/erp.models';
import { ErpStateService } from '../../services/erp-state.service';
import { DecimalPipe, DatePipe } from '@angular/common'
import {
  invoiceAmountBs,
  invoiceTotalUsd,
  invoiceTotalVes,
  isUsdCreditBalance,
  paymentAmountBs,
} from '../../utils/invoice-currency';

type InvoiceWithWithholdings = Invoice & {
  withholdingIvaPercent?: number;
  withholdingIvaAmount?: number;
  withholdingIslrPercent?: number;
  withholdingIslrAmount?: number;
  withholdingIslrNature?: string;
};

@Component({
  selector: 'app-invoice-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule, DecimalPipe, DatePipe],
  template: `
     @if (invoice(); as inv) {
      <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
        <div class="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
          
          <!-- Actions Bar -->
          <div class="px-6 py-3.5 bg-slate-900 text-white flex items-center justify-between no-print">
            <div class="flex items-center space-x-2">
              <mat-icon class="text-emerald-400">check_circle</mat-icon>
              <span class="text-sm font-semibold">Comprobante Fiscal Digital</span>
            </div>
            <div class="flex items-center space-x-2">
              <button (click)="printInvoice()" class="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold flex items-center space-x-1 transition-colors cursor-pointer">
                <mat-icon class="text-sm">print</mat-icon>
                <span>Imprimir / PDF</span>
              </button>
              <button (click)="closeModal.emit()" class="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer">
                <mat-icon>close</mat-icon>
              </button>
            </div>
          </div>

          <!-- Printable Document Container -->
          <div class="p-5 sm:p-8 overflow-y-auto space-y-3 sm:space-y-6 text-slate-800 text-xs sm:text-sm print:p-0 print:m-0 print:space-y-2 print-document invoice-half-letter" id="printable-invoice">
            
            <!-- Document Header -->
            <div class="flex justify-between items-start gap-3 border-b border-slate-200 pb-3 print:pb-2">
              <div>
                <div class="flex items-center space-x-2">
                  <span class="font-bold text-base sm:text-lg text-slate-900 tracking-tight print:text-sm">{{ stateService.companyProfile().legalName }}</span>
                </div>
                <p class="text-xs text-slate-600 font-semibold mt-1 print:text-[9px] print:mt-0.5">
                  RIF: {{ stateService.companyProfile().taxId }} • 
                  @if (stateService.companyProfile().isSpecialTaxpayer) {
                    <span class="text-indigo-700 font-bold">Sujeto Pasivo Especial (Agente de Percepción IGTF)</span>
                  } @else {
                    <span class="text-slate-600">Contribuyente Ordinario</span>
                  }
                </p>
                <p class="text-xs text-slate-500 print:text-[9px]">{{ stateService.companyProfile().address }}</p>
                <p class="text-xs text-slate-500 print:text-[9px]">{{ stateService.companyProfile().email }} • {{ stateService.companyProfile().phone }}</p>
              </div>

              <div class="text-right border border-slate-200 bg-slate-50/80 p-3 rounded-xl min-w-[180px] print:min-w-0 print:p-1.5 print:rounded-none print:bg-transparent">
                <p class="font-mono text-base font-bold text-slate-900 print:text-sm">{{ inv.invoiceNumber }}</p>
                <p class="text-[11px] text-slate-500 print:text-[9px]">Fecha de Emisión: {{ inv.date | date: 'dd-MM-yyyy HH:mm' }}</p>
                @if (inv.quoteOriginNumber) {
                  <p class="text-[11px] text-emerald-700 font-medium mt-0.5 print:text-[9px]">Ref. Cotización: {{ inv.quoteOriginNumber }}</p>
                }
              </div>
            </div>

            <!-- Client Info Grid & Exchange Rate Stamp -->
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs print:grid-cols-3 print:gap-2 print:p-2 print:rounded-none">
              <div>
                <span class="font-bold text-slate-400 uppercase tracking-wider block text-[10px] mb-0.5">Receptor / Cliente</span>
                <p class="font-semibold text-slate-900 text-sm">{{ inv.customerName }}</p>
                <p class="text-slate-600 font-mono">RIF / CI: {{ inv.customerTaxId }}</p>
              </div>

              <div>
                <span class="font-bold text-slate-400 uppercase tracking-wider block text-[10px] mb-0.5">Emisor & Despacho</span>
                <p class="text-slate-700">Vendedor: <span class="font-medium text-slate-900">{{ inv.sellerName }}</span></p>
                <p class="text-slate-700">Condición: <span class="text-emerald-700 font-bold">EMITIDA / PAGADA</span></p>
              </div>

              <div class="border-l-0 sm:border-l sm:border-slate-200 sm:pl-3">
                <span class="font-bold text-slate-400 uppercase tracking-wider block text-[10px] mb-0.5">Tipo de Cambio Oficial</span>
                <p class="font-mono font-bold text-slate-800">
                  Tasa BCV: Bs. {{ (inv.bcvRate) | number:'1.2-2' }} / USD
                </p>
                <p class="text-[10px] text-slate-500">
                  Origen: {{ inv.rateOrigin === 'API_BCV' ? 'Oficial BCV' : 'Manual' }} • Montos fiscales en Bolívares
                </p>
              </div>
            </div>

            <!-- Items Table -->
            <table class="w-full text-left text-xs border-collapse print:text-[9px]">
              <thead>
                <tr class="border-b-2 border-slate-200 text-slate-500 uppercase font-semibold text-[11px] print:text-[8px]">
                  <th class="py-2 print:py-1">SKU</th>
                  <th class="py-2 print:py-1">Descripción</th>
                  <th class="py-2 text-center print:py-1">Cant.</th>
                  <th class="py-2 text-right print:py-1">P. Unit (Bs.)</th>
                  <th class="py-2 text-center print:py-1">Alícuota</th>
                  <th class="py-2 text-right print:py-1">Subtotal (Bs.)</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                @for (item of inv.items; track item.productId) {
                  @if (item.unit === 'PCT') {
                    <tr>
                      <td colspan="5" class="py-2 print:py-0.5 font-medium text-slate-900">{{ item.name }}</td>
                      <td class="py-2 print:py-0.5 text-right font-mono font-medium text-slate-900">Bs. {{ amountBs(inv, item.subtotal) | number:'1.2-2' }}</td>
                    </tr>
                  } @else {
                    <tr>
                      <td class="py-2 print:py-0.5 font-mono text-slate-500 text-[11px]">{{ item.sku }}</td>
                      <td class="py-2 print:py-0.5 font-medium text-slate-900">
                        {{ item.name }}
                        @if (item.discountPercent > 0) {
                          <span class="text-[10px] text-emerald-600 font-mono ml-1">(-{{ item.discountPercent }}%)</span>
                        }
                      </td>
                      <td class="py-2 print:py-0.5 text-center">{{ item.quantity }} {{ item.unit }}</td>
                      <td class="py-2 print:py-0.5 text-right font-mono">Bs. {{ amountBs(inv, item.unitPrice) | number:'1.2-2' }}</td>
                      <td class="py-2 print:py-0.5 text-center">
                        @if (item.isTaxExempt || item.taxRate === 0) {
                          <span class="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold text-[10px]">
                            (E) Exento
                          </span>
                        } @else {
                          <span class="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 font-bold text-[10px]">
                            (G) {{ (((item.taxRate !== undefined ? item.taxRate : 0.16)) * 100).toFixed(0) }}%
                          </span>
                        }
                      </td>
                      <td class="py-2 print:py-0.5 text-right font-mono font-medium text-slate-900">Bs. {{ amountBs(inv, item.subtotal) | number:'1.2-2' }}</td>
                    </tr>
                  }
                }
              </tbody>
            </table>

            <!-- Tax Breakdown, Payment & Mathematical Multimoneda Totals -->
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-slate-200 pt-4 print:grid-cols-2 print:gap-2 print:pt-2">
              
              <!-- Payment methods used & IGTF declaration -->
              <div class="space-y-2.5">
                <div>
                  <span class="text-[11px] font-semibold text-slate-500 uppercase block mb-1">
                    Formas de Pago Registradas:
                  </span>
                  @for (pay of (inv.payments || []); track pay.method) {
                    <div class="flex items-center space-x-2 text-xs py-0.5">
                      <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                      <span class="font-medium text-slate-800">{{ pay.method === 'SALDO_A_FAVOR' ? 'Saldo a Favor / Anticipo' : pay.method.replace('_', ' ') }}:</span>
                      <span class="font-mono font-bold text-slate-900">
                        {{ pay.currency === 'VES' ? 'Bs. ' : pay.currency === 'EUR' ? '€ ' : '$' }}{{ (pay.amount || 0) | number:'1.2-2' }}
                      </span>
                      @if (isUsdCredit(pay)) {
                        <span class="text-slate-500 text-[10px] font-mono font-normal">
                          (Bs. {{ paymentBs(inv, pay) | number:'1.2-2' }})
                        </span>
                      }
                      @if (pay.reference) {
                        <span class="text-slate-400 text-[10px]">({{ pay.reference }})</span>
                      }
                    </div>
                  }

                  @if (inv.cashTendered !== undefined && inv.cashTendered !== null && inv.cashTendered > 0) {
                    <div class="mt-2 pt-2 border-t border-slate-200/80 space-y-1 text-xs">
                      <div class="flex items-center justify-between text-slate-700">
                        <span class="font-medium">Monto Pagado por Cliente:</span>
                        <span class="font-mono font-bold text-slate-900">
                          {{ inv.paymentCurrency === 'VES' ? 'Bs. ' : '$' }}{{ (inv.cashTendered || 0) | number:'1.2-2' }}
                        </span>
                      </div>
                      @if (inv.cashChangeDue !== undefined && inv.cashChangeDue !== null && inv.cashChangeDue > 0) {
                        <div class="flex items-center justify-between text-emerald-800 bg-emerald-50 px-2 py-1.5 rounded-lg border border-emerald-200">
                          <span class="font-bold flex items-center space-x-1">
                            <mat-icon class="text-xs text-emerald-600 print:hidden">price_check</mat-icon>
                            <span>Cambio / Vuelto:</span>
                          </span>
                          <div class="text-right font-mono">
                            <span class="font-bold text-emerald-700 text-xs">
                              {{ inv.paymentCurrency === 'VES' ? 'Bs. ' : '$' }}{{ (inv.cashChangeDue || 0) | number:'1.2-2' }}
                            </span>
                            @if (inv.paymentCurrency === 'USD' && inv.cashChangeDueVes) {
                              <span class="block text-[10px] text-slate-500 font-normal">
                                (Bs. {{ (inv.cashChangeDueVes || 0) | number:'1.2-2' }})
                              </span>
                            } @else if (inv.paymentCurrency === 'VES' && inv.cashChangeDueUsd) {
                              <span class="block text-[10px] text-slate-500 font-normal">
                                (\${{ (inv.cashChangeDueUsd || 0) | number:'1.2-2' }} USD)
                              </span>
                            }
                          </div>
                        </div>
                      }
                      @if (inv.retainedChangeAsCustomerCredit && inv.retainedChangeAsCustomerCredit > 0) {
                        <div class="flex items-center justify-between text-indigo-900 bg-indigo-50 px-2 py-1.5 rounded-lg border border-indigo-200 mt-1">
                          <span class="font-bold flex items-center space-x-1">
                            <mat-icon class="text-xs text-indigo-600 print:hidden">account_balance_wallet</mat-icon>
                            <span>Guardado en Saldo a Favor:</span>
                          </span>
                          <div class="text-right font-mono">
                            <span class="font-bold text-indigo-700 text-xs">
                              \${{ (inv.retainedChangeAsCustomerCredit || 0) | number:'1.2-2' }} USD
                            </span>
                            @if (inv.retainedChangeAsCustomerCreditVes) {
                              <span class="block text-[10px] text-indigo-600 font-normal">
                                (Bs. {{ (inv.retainedChangeAsCustomerCreditVes || 0) | number:'1.2-2' }})
                              </span>
                            }
                          </div>
                        </div>
                      }
                    </div>
                  }
                </div>

                @if (inv.taxDetails && inv.taxDetails.appliesIgtf && (inv.taxDetails.igtfAmount || 0) > 0) {
                  <div class="p-2.5 bg-indigo-50/80 border border-indigo-200 rounded-xl text-[11px] text-indigo-950 space-y-0.5">
                    <p class="font-bold flex items-center space-x-1 text-indigo-900">
                      <mat-icon class="text-sm text-indigo-600 print:hidden">account_balance</mat-icon>
                      <span>Percepción IGTF 3.00% (SENIAT - Pago en Moneda Extranjera)</span>
                    </p>
                    <p class="text-[10px] text-indigo-700">
                      Base Imponible IGTF: Bs. {{ amountBs(inv, inv.taxDetails.igtfBase) | number:'1.2-2' }} • Impuesto Percibido: Bs. {{ amountBs(inv, inv.taxDetails.igtfAmount) | number:'1.2-2' }}
                    </p>
                  </div>
                } @else {
                  <div class="p-2 bg-slate-50 border border-slate-200/70 rounded-xl text-[10px] text-slate-600 flex items-center space-x-1.5">
                    <mat-icon class="text-xs text-emerald-600 print:hidden">verified</mat-icon>
                    <span><strong>Exento de IGTF (0.00%):</strong> Operación cancelada en Bolívares / Medios Electrónicos Nacionales según normativa SENIAT.</span>
                  </div>
                }
              </div>

              <!-- Itemized Tax Breakdown and Multi-Currency Conversion Box -->
              <div class="space-y-1.5 text-xs text-right bg-slate-50 p-3 rounded-xl border border-slate-200">
                <div class="flex justify-between text-slate-600">
                  <span>Base Imponible Gravada:</span>
                  <span class="font-mono font-medium">Bs. {{ amountBs(inv, (inv.taxDetails && inv.taxDetails.taxableBase) || inv.subtotal) | number:'1.2-2' }}</span>
                </div>
                
                @if (inv.taxDetails && (inv.taxDetails.exemptBase || 0) > 0) {
                  <div class="flex justify-between text-emerald-700 font-medium">
                    <span>Base Exenta (0% IVA):</span>
                    <span class="font-mono">Bs. {{ amountBs(inv, inv.taxDetails.exemptBase) | number:'1.2-2' }}</span>
                  </div>
                }

                @if ((inv.discountTotal || 0) > 0) {
                  <div class="flex justify-between text-indigo-600 font-medium">
                    <span>Descuento Total:</span>
                    <span class="font-mono">-Bs. {{ amountBs(inv, inv.discountTotal) | number:'1.2-2' }}</span>
                  </div>
                }

                <div class="flex justify-between text-slate-600">
                  <span>IVA ({{ (inv.taxDetails && inv.taxDetails.ivaPercent) || 16 }}%):</span>
                  <span class="font-mono font-medium">Bs. {{ amountBs(inv, (inv.taxDetails && inv.taxDetails.ivaAmount) || 0) | number:'1.2-2' }}</span>
                </div>

                @if (inv.taxDetails && inv.taxDetails.appliesIgtf && (inv.taxDetails.igtfAmount || 0) > 0) {
                  <div class="flex justify-between text-indigo-800 font-semibold">
                    <span>Percepción IGTF (3% Divisas):</span>
                    <span class="font-mono">+Bs. {{ amountBs(inv, inv.taxDetails.igtfAmount) | number:'1.2-2' }}</span>
                  </div>
                }

                @if ((withholdingDetails(inv).withholdingIvaAmount || 0) > 0) {
                  <div class="flex justify-between text-amber-800 font-medium">
                    <span>Retención IVA ({{ withholdingDetails(inv).withholdingIvaPercent || 0 }}%):</span>
                    <span class="font-mono">-Bs. {{ amountBs(inv, withholdingDetails(inv).withholdingIvaAmount) | number:'1.2-2' }}</span>
                  </div>
                }

                @if ((withholdingDetails(inv).withholdingIslrAmount || 0) > 0) {
                  <div class="flex justify-between text-amber-800 font-medium">
                    <span>Retención ISLR ({{ withholdingDetails(inv).withholdingIslrPercent || 0 }}%{{ withholdingDetails(inv).withholdingIslrNature ? ' - ' + withholdingDetails(inv).withholdingIslrNature : '' }}):</span>
                    <span class="font-mono">-Bs. {{ amountBs(inv, withholdingDetails(inv).withholdingIslrAmount) | number:'1.2-2' }}</span>
                  </div>
                }

                <div class="flex justify-between text-sm font-bold text-slate-900 border-t border-slate-200 pt-1.5">
                  <span>TOTAL FACTURA (Bs.):</span>
                  <span class="font-mono text-base text-indigo-700">Bs. {{ totalBs(inv) | number:'1.2-2' }}</span>
                </div>

                <div class="flex justify-between text-xs font-bold text-slate-800">
                  <span>Equivalente USD:</span>
                  <span class="font-mono text-emerald-700">
                    \${{ totalUsd(inv) | number:'1.2-2' }}
                  </span>
                </div>
              </div>

            </div>

            <!-- Digital Seal Simulation -->
            <!-- <div class="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center space-x-3 text-[10px] text-slate-500">
              <div class="w-12 h-12 bg-white border border-slate-300 rounded flex items-center justify-center shrink-0">
                <mat-icon class="text-slate-400 text-2xl">qr_code_2</mat-icon>
              </div>
              <div class="overflow-hidden">
                <p class="font-semibold text-slate-700">Timbre Fiscal Digital Oficial (SENIAT / Facturación Electrónica)</p>
                <p class="font-mono truncate text-slate-400">{{ inv.digitalSeal }}</p>
                <p>Documento tributario electrónico certificado con trazabilidad y tipo de cambio BCV oficial.</p>
              </div>
            </div> -->

          </div>

          <!-- Footer -->
          <div class="px-6 py-3 bg-slate-50 border-t border-slate-200 flex justify-end no-print">
            <button (click)="closeModal.emit()" class="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer">
              Cerrar Comprobante
            </button>
          </div>

        </div>
      </div>
    }
  `
})
export class InvoiceModal implements OnDestroy {
  invoice = input<Invoice | null>(null);
  closeModal = output<void>();
  readonly stateService = inject(ErpStateService);
  readonly isPrinting = signal(false);
  private afterPrintHandler?: () => void;

  ngOnDestroy(): void {
    if (this.afterPrintHandler && typeof window !== 'undefined') {
      window.removeEventListener('afterprint', this.afterPrintHandler);
    }
  }

  withholdingDetails(invoice: Invoice): InvoiceWithWithholdings {
    return invoice as InvoiceWithWithholdings;
  }

  amountBs(invoice: Invoice, amount: number | undefined | null): number {
    return invoiceAmountBs(invoice, amount);
  }

  totalBs(invoice: Invoice): number {
    return invoiceTotalVes(invoice);
  }

  totalUsd(invoice: Invoice): number {
    return invoiceTotalUsd(invoice);
  }

  paymentBs(invoice: Invoice, payment: PaymentRecord): number {
    return paymentAmountBs(invoice, payment);
  }

  isUsdCredit(payment: PaymentRecord): boolean {
    return isUsdCreditBalance(payment);
  }
  OnInit() {
    console.log('Invoice Modal Initialized with invoice:', this.invoice());
  }

  printInvoice() {
    if (typeof window !== 'undefined') {
      if (this.afterPrintHandler) window.removeEventListener('afterprint', this.afterPrintHandler);
      this.isPrinting.set(true);
      this.afterPrintHandler = () => {
        this.isPrinting.set(false);
        this.afterPrintHandler = undefined;
      };
      window.addEventListener('afterprint', this.afterPrintHandler, { once: true });
      try {
        window.print();
      } catch (error) {
        window.removeEventListener('afterprint', this.afterPrintHandler);
        this.afterPrintHandler = undefined;
        this.isPrinting.set(false);
        throw error;
      }
    }
  }
}
