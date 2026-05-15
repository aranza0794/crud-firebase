// src/app/services/producto.service.ts

import { Injectable } from '@angular/core';
import { initializeApp, getApps } from 'firebase/app';
import {
  getFirestore,
  collection,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  serverTimestamp,
} from 'firebase/firestore';
import { Observable } from 'rxjs';
import { Producto } from '../interfaces/producto.interface';
import { environment } from '../../environment/environment';

@Injectable({
  providedIn: 'root'
})
export class ProductoService {

  private db;

  constructor() {
    const app = getApps().length
      ? getApps()[0]
      : initializeApp(environment.firebase);
    this.db = getFirestore(app);
  }

  getProductos(): Observable<Producto[]> {
    return new Observable(observer => {
      const ref = collection(this.db, 'productos');
      const unsubscribe = onSnapshot(ref,
        (snapshot) => {
          const productos = snapshot.docs.map(d => ({
            id: d.id,
            ...d.data()
          })) as Producto[];
          observer.next(productos);
        },
        (error) => observer.error(error)
      );
      return () => unsubscribe();
    });
  }

  async agregarProducto(producto: Omit<Producto, 'id'>): Promise<void> {
    const ref = collection(this.db, 'productos');
    await addDoc(ref, { ...producto, createdAt: serverTimestamp() });
  }

  async actualizarProducto(id: string, producto: Partial<Producto>): Promise<void> {
    const ref = doc(this.db, 'productos', id);
    await updateDoc(ref, { ...producto });
  }

  async eliminarProducto(id: string): Promise<void> {
    const ref = doc(this.db, 'productos', id);
    await deleteDoc(ref);
  }
}