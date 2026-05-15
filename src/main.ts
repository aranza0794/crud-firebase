import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app.component'; // Aquí lo importas como AppComponent

// Cambia 'App' por 'AppComponent' aquí abajo:
bootstrapApplication(AppComponent, appConfig) 
  .catch((err) => console.error(err));