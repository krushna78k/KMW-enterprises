
import { Routes } from '@angular/router';
import { Products } from './products/products';
import { Dashboard } from './dashboard/dashboard';
import { Purchases } from './purchases/purchases';
import { Billing } from './billing/billing';
import { Customers } from './customers/customers';
import { Reports } from './reports/reports';
import { Employees } from './employees/employees';
import { Settings } from './settings/settings';

export const routes: Routes = [
  {
    path: '',
    component: Dashboard
  },
  {
    path: 'products',
    component: Products
  },
  {
    path: 'purchases',
    component: Purchases
  },
  {
    path: 'billing',
    component: Billing
  },
  {
    path: 'customers',
    component: Customers
  },
  {
    path: 'reports',
    component: Reports
  },
  {
    path: 'employees',
    component: Employees
  },
  {
    path: 'settings',
    component: Settings
  }
];
