
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "attachments": {
                  Row: {
                    "company_id": string,"content_type": string,"created_at": string,"created_by": string,"expense_id": string | null,"file_name": string,"id": string,"order_id": string | null,"repair_id": string | null,"size_bytes": number,"storage_path": string
                  }
                  ComputedFields: never
                  Insert: {
                    "company_id"?: string,"content_type": string,"created_at"?: string,"created_by"?: string,"expense_id"?: string | null,"file_name": string,"id"?: string,"order_id"?: string | null,"repair_id"?: string | null,"size_bytes": number,"storage_path": string
                  }
                  Update: {
                    "company_id"?: string,"content_type"?: string,"created_at"?: string,"created_by"?: string,"expense_id"?: string | null,"file_name"?: string,"id"?: string,"order_id"?: string | null,"repair_id"?: string | null,"size_bytes"?: number,"storage_path"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "attachments_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attachments_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attachments_expense_id_fkey"
      columns: ["expense_id"]
isOneToOne: false
      referencedRelation: "expenses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attachments_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "order_balances"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "attachments_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attachments_repair_id_fkey"
      columns: ["repair_id"]
isOneToOne: false
      referencedRelation: "repairs"
      referencedColumns: ["id"]
    }
                  ]
                },"charges": {
                  Row: {
                    "amount_minor": number,"calculated_amount_minor": number,"charge_date": string,"company_id": string,"contact_id": string,"created_at": string,"created_by": string,"description": string | null,"equipment_id": string | null,"id": string,"needs_review": boolean,"order_id": string,"period_from": string,"period_to": string,"pricing_method": string,"quantity": number,"reason": string | null,"unit_price_minor": number | null,"updated_at": string,"updated_by": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_minor": number,"calculated_amount_minor"?: number,"charge_date": string,"company_id": string,"contact_id": string,"created_at"?: string,"created_by"?: string,"description"?: string | null,"equipment_id"?: string | null,"id"?: string,"needs_review"?: boolean,"order_id": string,"period_from": string,"period_to": string,"pricing_method": string,"quantity": number,"reason"?: string | null,"unit_price_minor"?: number | null,"updated_at"?: string,"updated_by"?: string
                  }
                  Update: {
                    "amount_minor"?: number,"calculated_amount_minor"?: number,"charge_date"?: string,"company_id"?: string,"contact_id"?: string,"created_at"?: string,"created_by"?: string,"description"?: string | null,"equipment_id"?: string | null,"id"?: string,"needs_review"?: boolean,"order_id"?: string,"period_from"?: string,"period_to"?: string,"pricing_method"?: string,"quantity"?: number,"reason"?: string | null,"unit_price_minor"?: number | null,"updated_at"?: string,"updated_by"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "charges_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "charges_contact_id_fkey"
      columns: ["contact_id"]
isOneToOne: false
      referencedRelation: "contacts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "charges_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "charges_equipment_id_fkey"
      columns: ["equipment_id"]
isOneToOne: false
      referencedRelation: "equipment"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "charges_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "order_balances"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "charges_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "charges_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"companies": {
                  Row: {
                    "created_at": string,"created_by": string,"currency_code": string,"currency_minor_unit": number,"id": string,"name": string,"opening_cash_minor": number | null,"opening_cash_note": string | null,"time_zone": string,"tracking_start_on": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by": string,"currency_code": string,"currency_minor_unit": number,"id"?: string,"name": string,"opening_cash_minor"?: number | null,"opening_cash_note"?: string | null,"time_zone": string,"tracking_start_on"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string,"currency_code"?: string,"currency_minor_unit"?: number,"id"?: string,"name"?: string,"opening_cash_minor"?: number | null,"opening_cash_note"?: string | null,"time_zone"?: string,"tracking_start_on"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "companies_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"company_members": {
                  Row: {
                    "company_id": string,"created_at": string,"created_by": string,"id": string,"invited_email": string | null,"role": string,"status": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "company_id": string,"created_at"?: string,"created_by": string,"id"?: string,"invited_email"?: string | null,"role": string,"status": string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "company_id"?: string,"created_at"?: string,"created_by"?: string,"id"?: string,"invited_email"?: string | null,"role"?: string,"status"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "company_members_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "company_members_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "company_members_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"contacts": {
                  Row: {
                    "archived_at": string | null,"company_id": string,"contact_name": string | null,"created_at": string,"created_by": string,"id": string,"name": string,"notes": string | null,"opening_note": string | null,"opening_payable_minor": number,"opening_receivable_minor": number,"phone": string | null,"updated_at": string,"updated_by": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archived_at"?: string | null,"company_id"?: string,"contact_name"?: string | null,"created_at"?: string,"created_by"?: string,"id"?: string,"name": string,"notes"?: string | null,"opening_note"?: string | null,"opening_payable_minor"?: number,"opening_receivable_minor"?: number,"phone"?: string | null,"updated_at"?: string,"updated_by"?: string
                  }
                  Update: {
                    "archived_at"?: string | null,"company_id"?: string,"contact_name"?: string | null,"created_at"?: string,"created_by"?: string,"id"?: string,"name"?: string,"notes"?: string | null,"opening_note"?: string | null,"opening_payable_minor"?: number,"opening_receivable_minor"?: number,"phone"?: string | null,"updated_at"?: string,"updated_by"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "contacts_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "contacts_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "contacts_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"employees": {
                  Row: {
                    "archived_at": string | null,"company_id": string,"created_at": string,"created_by": string,"daily_rate_minor": number | null,"id": string,"name": string,"notes": string | null,"opening_balance_minor": number,"opening_balance_note": string | null,"phone": string | null,"updated_at": string,"updated_by": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archived_at"?: string | null,"company_id"?: string,"created_at"?: string,"created_by"?: string,"daily_rate_minor"?: number | null,"id"?: string,"name": string,"notes"?: string | null,"opening_balance_minor"?: number,"opening_balance_note"?: string | null,"phone"?: string | null,"updated_at"?: string,"updated_by"?: string
                  }
                  Update: {
                    "archived_at"?: string | null,"company_id"?: string,"created_at"?: string,"created_by"?: string,"daily_rate_minor"?: number | null,"id"?: string,"name"?: string,"notes"?: string | null,"opening_balance_minor"?: number,"opening_balance_note"?: string | null,"phone"?: string | null,"updated_at"?: string,"updated_by"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "employees_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "employees_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "employees_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"equipment": {
                  Row: {
                    "aliases": (string)[],"archived_at": string | null,"brand": string | null,"company_id": string,"created_at": string,"created_by": string,"id": string,"is_external": boolean,"model": string | null,"name": string,"notes": string | null,"plate_number": string | null,"type": string,"updated_at": string,"updated_by": string
                  }
                  ComputedFields: never
                  Insert: {
                    "aliases"?: (string)[],"archived_at"?: string | null,"brand"?: string | null,"company_id"?: string,"created_at"?: string,"created_by"?: string,"id"?: string,"is_external"?: boolean,"model"?: string | null,"name": string,"notes"?: string | null,"plate_number"?: string | null,"type": string,"updated_at"?: string,"updated_by"?: string
                  }
                  Update: {
                    "aliases"?: (string)[],"archived_at"?: string | null,"brand"?: string | null,"company_id"?: string,"created_at"?: string,"created_by"?: string,"id"?: string,"is_external"?: boolean,"model"?: string | null,"name"?: string,"notes"?: string | null,"plate_number"?: string | null,"type"?: string,"updated_at"?: string,"updated_by"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "equipment_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "equipment_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "equipment_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"expenses": {
                  Row: {
                    "amount_minor": number | null,"category": string,"company_id": string,"contact_id": string | null,"created_at": string,"created_by": string,"description": string,"equipment_id": string | null,"expense_date": string,"fuel_liters": number | null,"id": string,"is_paid_now": boolean,"needs_review": boolean,"notes": string | null,"order_id": string | null,"repair_id": string | null,"source_text": string | null,"updated_at": string,"updated_by": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_minor"?: number | null,"category": string,"company_id"?: string,"contact_id"?: string | null,"created_at"?: string,"created_by"?: string,"description": string,"equipment_id"?: string | null,"expense_date": string,"fuel_liters"?: number | null,"id"?: string,"is_paid_now"?: boolean,"needs_review"?: boolean,"notes"?: string | null,"order_id"?: string | null,"repair_id"?: string | null,"source_text"?: string | null,"updated_at"?: string,"updated_by"?: string
                  }
                  Update: {
                    "amount_minor"?: number | null,"category"?: string,"company_id"?: string,"contact_id"?: string | null,"created_at"?: string,"created_by"?: string,"description"?: string,"equipment_id"?: string | null,"expense_date"?: string,"fuel_liters"?: number | null,"id"?: string,"is_paid_now"?: boolean,"needs_review"?: boolean,"notes"?: string | null,"order_id"?: string | null,"repair_id"?: string | null,"source_text"?: string | null,"updated_at"?: string,"updated_by"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "expenses_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "expenses_contact_id_fkey"
      columns: ["contact_id"]
isOneToOne: false
      referencedRelation: "contacts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "expenses_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "expenses_equipment_id_fkey"
      columns: ["equipment_id"]
isOneToOne: false
      referencedRelation: "equipment"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "expenses_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "order_balances"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "expenses_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "expenses_repair_id_fkey"
      columns: ["repair_id"]
isOneToOne: false
      referencedRelation: "repairs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "expenses_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"order_rates": {
                  Row: {
                    "company_id": string,"created_at": string,"equipment_id": string,"id": string,"order_id": string,"pricing_method": string,"unit_price_minor": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "company_id"?: string,"created_at"?: string,"equipment_id": string,"id"?: string,"order_id": string,"pricing_method": string,"unit_price_minor"?: number | null
                  }
                  Update: {
                    "company_id"?: string,"created_at"?: string,"equipment_id"?: string,"id"?: string,"order_id"?: string,"pricing_method"?: string,"unit_price_minor"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_rates_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_rates_equipment_id_fkey"
      columns: ["equipment_id"]
isOneToOne: false
      referencedRelation: "equipment"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_rates_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "order_balances"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "order_rates_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    }
                  ]
                },"orders": {
                  Row: {
                    "company_id": string,"contact_id": string,"created_at": string,"created_by": string,"ends_on": string | null,"id": string,"place": string | null,"pricing_method": string,"rounding_step_minutes": number,"starts_on": string | null,"status": string,"terms_text": string | null,"title": string,"unit_price_minor": number | null,"updated_at": string,"updated_by": string
                  }
                  ComputedFields: never
                  Insert: {
                    "company_id"?: string,"contact_id": string,"created_at"?: string,"created_by"?: string,"ends_on"?: string | null,"id"?: string,"place"?: string | null,"pricing_method"?: string,"rounding_step_minutes"?: number,"starts_on"?: string | null,"status"?: string,"terms_text"?: string | null,"title": string,"unit_price_minor"?: number | null,"updated_at"?: string,"updated_by"?: string
                  }
                  Update: {
                    "company_id"?: string,"contact_id"?: string,"created_at"?: string,"created_by"?: string,"ends_on"?: string | null,"id"?: string,"place"?: string | null,"pricing_method"?: string,"rounding_step_minutes"?: number,"starts_on"?: string | null,"status"?: string,"terms_text"?: string | null,"title"?: string,"unit_price_minor"?: number | null,"updated_at"?: string,"updated_by"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "orders_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "orders_contact_id_fkey"
      columns: ["contact_id"]
isOneToOne: false
      referencedRelation: "contacts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "orders_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "orders_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"payments": {
                  Row: {
                    "amount_minor": number,"company_id": string,"contact_id": string | null,"created_at": string,"created_by": string,"description": string | null,"direction": string,"employee_id": string | null,"expense_id": string | null,"id": string,"is_auto": boolean,"needs_review": boolean,"order_id": string | null,"payment_date": string,"reference": string | null,"updated_at": string,"updated_by": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_minor": number,"company_id"?: string,"contact_id"?: string | null,"created_at"?: string,"created_by"?: string,"description"?: string | null,"direction": string,"employee_id"?: string | null,"expense_id"?: string | null,"id"?: string,"is_auto"?: boolean,"needs_review"?: boolean,"order_id"?: string | null,"payment_date": string,"reference"?: string | null,"updated_at"?: string,"updated_by"?: string
                  }
                  Update: {
                    "amount_minor"?: number,"company_id"?: string,"contact_id"?: string | null,"created_at"?: string,"created_by"?: string,"description"?: string | null,"direction"?: string,"employee_id"?: string | null,"expense_id"?: string | null,"id"?: string,"is_auto"?: boolean,"needs_review"?: boolean,"order_id"?: string | null,"payment_date"?: string,"reference"?: string | null,"updated_at"?: string,"updated_by"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "payments_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_contact_id_fkey"
      columns: ["contact_id"]
isOneToOne: false
      referencedRelation: "contacts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_employee_id_fkey"
      columns: ["employee_id"]
isOneToOne: false
      referencedRelation: "employees"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_expense_id_fkey"
      columns: ["expense_id"]
isOneToOne: false
      referencedRelation: "expenses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "order_balances"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "payments_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"display_name": string,"id": string,"ui_locale": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"display_name"?: string,"id": string,"ui_locale"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"display_name"?: string,"id"?: string,"ui_locale"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"repairs": {
                  Row: {
                    "company_id": string,"completed_on": string | null,"created_at": string,"created_by": string,"description": string | null,"equipment_id": string,"id": string,"started_on": string,"title": string,"updated_at": string,"updated_by": string
                  }
                  ComputedFields: never
                  Insert: {
                    "company_id"?: string,"completed_on"?: string | null,"created_at"?: string,"created_by"?: string,"description"?: string | null,"equipment_id": string,"id"?: string,"started_on": string,"title": string,"updated_at"?: string,"updated_by"?: string
                  }
                  Update: {
                    "company_id"?: string,"completed_on"?: string | null,"created_at"?: string,"created_by"?: string,"description"?: string | null,"equipment_id"?: string,"id"?: string,"started_on"?: string,"title"?: string,"updated_at"?: string,"updated_by"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "repairs_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "repairs_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "repairs_equipment_id_fkey"
      columns: ["equipment_id"]
isOneToOne: false
      referencedRelation: "equipment"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "repairs_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"timesheet_days": {
                  Row: {
                    "amount_minor": number | null,"bonus_minor": number,"company_id": string,"confirmed_at": string | null,"confirmed_by": string | null,"created_at": string,"created_by": string,"employee_id": string,"id": string,"is_confirmed": boolean,"note": string | null,"status": string,"updated_at": string,"updated_by": string,"work_date": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_minor"?: number | null,"bonus_minor"?: number,"company_id"?: string,"confirmed_at"?: string | null,"confirmed_by"?: string | null,"created_at"?: string,"created_by"?: string,"employee_id": string,"id"?: string,"is_confirmed"?: boolean,"note"?: string | null,"status": string,"updated_at"?: string,"updated_by"?: string,"work_date": string
                  }
                  Update: {
                    "amount_minor"?: number | null,"bonus_minor"?: number,"company_id"?: string,"confirmed_at"?: string | null,"confirmed_by"?: string | null,"created_at"?: string,"created_by"?: string,"employee_id"?: string,"id"?: string,"is_confirmed"?: boolean,"note"?: string | null,"status"?: string,"updated_at"?: string,"updated_by"?: string,"work_date"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "timesheet_days_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "timesheet_days_confirmed_by_fkey"
      columns: ["confirmed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "timesheet_days_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "timesheet_days_employee_id_fkey"
      columns: ["employee_id"]
isOneToOne: false
      referencedRelation: "employees"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "timesheet_days_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"work_entries": {
                  Row: {
                    "charge_id": string | null,"company_id": string,"created_at": string,"created_by": string,"description": string | null,"equipment_id": string,"id": string,"intervals": NonNullable<Json>,"kind": string,"manual_minutes": number | null,"needs_review": boolean,"net_minutes": number | null,"order_id": string | null,"place": string | null,"source_text": string | null,"trip_count": number | null,"updated_at": string,"updated_by": string,"work_date": string
                  }
                  ComputedFields: never
                  Insert: {
                    "charge_id"?: string | null,"company_id"?: string,"created_at"?: string,"created_by"?: string,"description"?: string | null,"equipment_id": string,"id"?: string,"intervals"?: NonNullable<Json>,"kind": string,"manual_minutes"?: number | null,"needs_review"?: boolean,"net_minutes"?: number | null,"order_id"?: string | null,"place"?: string | null,"source_text"?: string | null,"trip_count"?: number | null,"updated_at"?: string,"updated_by"?: string,"work_date": string
                  }
                  Update: {
                    "charge_id"?: string | null,"company_id"?: string,"created_at"?: string,"created_by"?: string,"description"?: string | null,"equipment_id"?: string,"id"?: string,"intervals"?: NonNullable<Json>,"kind"?: string,"manual_minutes"?: number | null,"needs_review"?: boolean,"net_minutes"?: number | null,"order_id"?: string | null,"place"?: string | null,"source_text"?: string | null,"trip_count"?: number | null,"updated_at"?: string,"updated_by"?: string,"work_date"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "work_entries_charge_id_fkey"
      columns: ["charge_id"]
isOneToOne: false
      referencedRelation: "charges"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "work_entries_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "work_entries_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "work_entries_equipment_id_fkey"
      columns: ["equipment_id"]
isOneToOne: false
      referencedRelation: "equipment"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "work_entries_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "order_balances"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "work_entries_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "work_entries_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "contact_balances": {
                  Row: {
                    "charged_minor": number | null,"company_id": string | null,"contact_id": string | null,"opening_payable_minor": number | null,"opening_receivable_minor": number | null,"paid_minor": number | null,"payable_minor": number | null,"purchased_minor": number | null,"receivable_minor": number | null,"received_minor": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"employee_balances": {
                  Row: {
                    "accrued_minor": number | null,"balance_minor": number | null,"company_id": string | null,"employee_id": string | null,"opening_balance_minor": number | null,"paid_minor": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"order_balances": {
                  Row: {
                    "balance_minor": number | null,"charged_minor": number | null,"company_id": string,"contact_id": string,"order_id": string,"received_minor": number | null,"uncharged_count": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "orders_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "orders_contact_id_fkey"
      columns: ["contact_id"]
isOneToOne: false
      referencedRelation: "contacts"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "accept_invitation":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"attach_invited_member":
{ Args: { "p_email": string,"p_owner_id": string,"p_user_id": string }; Returns: undefined
                           },
"charge_calculation":
{ Args: { "p_charge_id": string,"p_method": string,"p_rounding_step": number,"p_unit_price_minor": number }; Returns: Record<string, unknown>
                           },
"clean_text":
{ Args: { "p_value": string }; Returns: string
                           },
"company_has_amounts":
{ Args: { "p_company_id": string }; Returns: boolean
                           },
"company_today":
{ Args: { "p_company_id": string }; Returns: string
                           },
"confirm_timesheet_week":
{ Args: { "p_week_start": string }; Returns: number
                           },
"contact_balances_on":
{ Args: { "p_on": string }; Returns: {
              "charged_minor": number,"company_id": string,"contact_id": string,"opening_payable_minor": number,"opening_receivable_minor": number,"paid_minor": number,"payable_minor": number,"purchased_minor": number,"receivable_minor": number,"received_minor": number
            }[]
                           },
"create_company":
{ Args: { "p_currency_code": string,"p_currency_minor_unit": number,"p_name": string,"p_time_zone": string }; Returns: string
                           },
"current_company_id":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"dashboard_summary":
{ Args: { "p_from": string,"p_to": string }; Returns: Json
                           },
"employee_balances_on":
{ Args: { "p_on": string }; Returns: {
              "accrued_minor": number,"balance_minor": number,"company_id": string,"employee_id": string,"opening_balance_minor": number,"paid_minor": number
            }[]
                           },
"invite_member":
{ Args: { "p_email": string }; Returns: string
                           },
"is_company_owner":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"money_summary":
{ Args: { "p_from": string,"p_to": string }; Returns: {
              "before_minor": number,"in_minor": number,"opening_cash_minor": number,"out_minor": number,"total_minor": number,"tracking_start_on": string
            }[]
                           },
"repeat_previous_day":
{ Args: { "p_equipment_id"?: string,"p_work_date": string }; Returns: Json
                           },
"revoke_member":
{ Args: { "p_member_id": string }; Returns: undefined
                           },
"save_charges":
{ Args: { "p_items": Json }; Returns: {
              "amount_minor": number,
"calculated_amount_minor": number,
"charge_date": string,
"company_id": string,
"contact_id": string,
"created_at": string,
"created_by": string,
"description": string | null,
"equipment_id": string | null,
"id": string,
"needs_review": boolean,
"order_id": string,
"period_from": string,
"period_to": string,
"pricing_method": string,
"quantity": number,
"reason": string | null,
"unit_price_minor": number | null,
"updated_at": string,
"updated_by": string
            }[]
                          SetofOptions: {
        from: "*"
        to: "charges"
        isOneToOne: false
        isSetofReturn: true
      } },
"set_order_rates":
{ Args: { "p_order_id": string,"p_rates": Json }; Returns: {
              "company_id": string,
"created_at": string,
"equipment_id": string,
"id": string,
"order_id": string,
"pricing_method": string,
"unit_price_minor": number | null
            }[]
                          SetofOptions: {
        from: "*"
        to: "order_rates"
        isOneToOne: false
        isSetofReturn: true
      } },
"work_time_minutes":
{ Args: { "p_is_end": boolean,"p_value": string }; Returns: number
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
