import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export interface EmployeeRecord {
  employeeId: number;
  employeeName: string;
  role: string;
  phoneNumber: string;
  salary: number;
  joiningDate: string;
  isActive: boolean;
  notes?: string | null;
}

export type EmployeePayload = Omit<EmployeeRecord, 'employeeId'>;

@Injectable({
  providedIn: 'root',
})
export class EmployeeService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:5239/api/employees';

  getEmployees(): Observable<EmployeeRecord[]> {
    return this.http.get<EmployeeRecord[]>(`${this.apiUrl}?_=${Date.now()}`);
  }

  addEmployee(payload: EmployeePayload): Observable<EmployeeRecord> {
    return this.http.post<EmployeeRecord>(this.apiUrl, payload);
  }

  updateEmployee(id: number, payload: EmployeePayload): Observable<EmployeeRecord> {
    return this.http.put<EmployeeRecord>(`${this.apiUrl}/${id}`, payload);
  }

  deleteEmployee(id: number): Observable<string> {
    return this.http.delete(`${this.apiUrl}/${id}`, { responseType: 'text' });
  }
}
