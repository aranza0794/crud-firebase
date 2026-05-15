// src/app/components/productos/productos.component.ts

import { Component, OnInit, inject, Renderer2, ViewEncapsulation, ChangeDetectorRef } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import { ProductoService } from '../../services/producto.service';
import { Producto } from '../../interfaces/producto.interface';

@Component({
  selector: 'app-productos',
  standalone: true,
  imports: [CommonModule, FormsModule, CurrencyPipe],
  templateUrl: './productos.component.html',
  styleUrls: ['./productos.component.css'],
  encapsulation: ViewEncapsulation.None
})
export class ProductosComponent implements OnInit {

  private productoService = inject(ProductoService);
  private renderer        = inject(Renderer2);
  private cdr             = inject(ChangeDetectorRef);

  productos$!: Observable<Producto[]>;

  formulario: Omit<Producto, 'id'> = this.getFormularioVacio();
  errores: { [key: string]: string } = {};

  modoEdicion           = false;
  idEditando: string | null = null;
  cargando              = false;
  mostrarFormulario     = false;
  mostrarConfirmacion   = false;
  idAEliminar: string | null = null;
  busqueda              = '';
  categoriaSeleccionada = '';
  mensajeExito          = '';
  temaOscuro            = true;

  columnaOrden: keyof Producto | '' = '';
  ordenAsc = true;

  readonly categorias = [
    'Electrónica', 'Ropa', 'Alimentos', 'Hogar', 'Deportes', 'Otros'
  ];

  ngOnInit(): void {
    this.productos$ = this.productoService.getProductos();
    const temaGuardado = localStorage.getItem('tema');
    if (temaGuardado) this.temaOscuro = temaGuardado === 'oscuro';
    this.aplicarTemaBody();
  }

  getFormularioVacio(): Omit<Producto, 'id'> {
    return { nombre: '', descripcion: '', precio: 0, categoria: '', stock: null as any };
  }

  getLineas(texto: string): string[] {
  if (!texto) return ['—'];
  return texto.split('\n').filter(l => l.trim() !== '');
}

  mostrarMensaje(texto: string): void {
    this.mensajeExito = texto;
    this.cdr.detectChanges();
    setTimeout(() => {
      this.mensajeExito = '';
      this.cdr.detectChanges();
    }, 3500);
  }

  toggleTema(): void {
    this.temaOscuro = !this.temaOscuro;
    localStorage.setItem('tema', this.temaOscuro ? 'oscuro' : 'claro');
    this.aplicarTemaBody();
  }

  aplicarTemaBody(): void {
    if (this.temaOscuro) {
      this.renderer.removeClass(document.body, 'body-claro');
      this.renderer.addClass(document.body, 'body-oscuro');
    } else {
      this.renderer.removeClass(document.body, 'body-oscuro');
      this.renderer.addClass(document.body, 'body-claro');
    }
  }

  formatearFecha(fecha: any): string {
    if (!fecha) return '—';
    try {
      const date = fecha.toDate ? fecha.toDate() : new Date(fecha);
      return date.toLocaleDateString('es-MX', {
        day: '2-digit', month: '2-digit', year: '2-digit'
      });
    } catch { return '—'; }
  }

  validar(): boolean {
    this.errores = {};
    if (!this.formulario.nombre.trim())
      this.errores['nombre'] = 'El nombre es obligatorio';
    if (!this.formulario.categoria)
      this.errores['categoria'] = 'Selecciona una categoría';
    if (this.formulario.precio <= 0)
      this.errores['precio'] = 'El precio debe ser mayor a 0';
    if (this.formulario.stock < 0)
      this.errores['stock'] = 'El stock no puede ser negativo';
    return Object.keys(this.errores).length === 0;
  }

  async guardar(): Promise<void> {
    if (!this.validar()) return;
    this.cargando = true;
    this.cdr.detectChanges();

    try {
      if (this.modoEdicion && this.idEditando) {
        await this.productoService.actualizarProducto(this.idEditando, this.formulario);
        this.mostrarFormulario = false;
        this.modoEdicion       = false;
        this.idEditando        = null;
        this.formulario        = this.getFormularioVacio();
        this.errores           = {};
        this.cargando          = false;
        this.cdr.detectChanges();
        this.mostrarMensaje('✅ Actualizado correctamente');
      } else {
        await this.productoService.agregarProducto(this.formulario);
        this.mostrarFormulario = false;
        this.formulario        = this.getFormularioVacio();
        this.errores           = {};
        this.cargando          = false;
        this.cdr.detectChanges();
        this.mostrarMensaje('✅ Producto creado correctamente');
      }
    } catch (e) {
      console.error(e);
      this.cargando = false;
      this.cdr.detectChanges();
    }
  }

  editar(producto: Producto): void {
    this.modoEdicion  = true;
    this.idEditando   = producto.id!;
    this.errores      = {};
    this.formulario   = {
      nombre:      producto.nombre,
      descripcion: producto.descripcion,
      precio:      producto.precio,
      categoria:   producto.categoria,
      stock:       producto.stock
    };
    this.mostrarFormulario = true;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  confirmarEliminar(id: string): void {
    this.idAEliminar         = id;
    this.mostrarConfirmacion = true;
  }

  async eliminarConfirmado(): Promise<void> {
    if (!this.idAEliminar) return;
    this.cargando = true;
    this.cdr.detectChanges();

    try {
      await this.productoService.eliminarProducto(this.idAEliminar);
      this.mostrarConfirmacion = false;
      this.idAEliminar         = null;
      this.cargando            = false;
      this.cdr.detectChanges();
      this.mostrarMensaje('🗑️ Eliminado correctamente');
    } catch (e) {
      console.error(e);
      this.cargando = false;
      this.cdr.detectChanges();
    }
  }

  cancelarEliminar(): void {
    this.mostrarConfirmacion = false;
    this.idAEliminar         = null;
  }

  cancelar(): void {
    this.formulario        = this.getFormularioVacio();
    this.errores           = {};
    this.modoEdicion       = false;
    this.idEditando        = null;
    this.mostrarFormulario = false;
  }

  abrirFormulario(): void {
    this.cancelar();
    this.mostrarFormulario = true;
  }

  ordenarPor(col: keyof Producto): void {
    if (this.columnaOrden === col) {
      this.ordenAsc = !this.ordenAsc;
    } else {
      this.columnaOrden = col;
      this.ordenAsc     = true;
    }
  }

  iconoOrden(col: keyof Producto): string {
    if (this.columnaOrden !== col) return '↕';
    return this.ordenAsc ? '↑' : '↓';
  }

  filtrar(productos: Producto[]): Producto[] {
    let lista = [...productos];
    if (this.categoriaSeleccionada)
      lista = lista.filter(p => p.categoria === this.categoriaSeleccionada);
    if (this.busqueda.trim()) {
      const b = this.busqueda.toLowerCase();
      lista = lista.filter(p =>
        p.nombre.toLowerCase().includes(b) ||
        p.categoria.toLowerCase().includes(b) ||
        (p.descripcion || '').toLowerCase().includes(b)
      );
    }
    if (this.columnaOrden) {
      const col = this.columnaOrden;
      lista.sort((a, b) => {
        const va = a[col] ?? '';
        const vb = b[col] ?? '';
        const cmp = va < vb ? -1 : va > vb ? 1 : 0;
        return this.ordenAsc ? cmp : -cmp;
      });
    }
    return lista;
  }

  stockCritico(productos: Producto[]): number {
    return productos.filter(p => p.stock <= 5).length;
  }

  getTotalValor(productos: Producto[]): number {
    return productos.reduce((acc, p) => acc + (p.precio * p.stock), 0);
  }

  getTotalStock(productos: Producto[]): number {
    return productos.reduce((acc, p) => acc + p.stock, 0);
  }
}