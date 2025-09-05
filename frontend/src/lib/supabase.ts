import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Types for our database
export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          nome: string
          tipo_usuario: 'padrao' | 'admin'
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          nome: string
          tipo_usuario?: 'padrao' | 'admin'
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          nome?: string
          tipo_usuario?: 'padrao' | 'admin'
          created_at?: string
          updated_at?: string
        }
      }
      parameters: {
        Row: {
          id: string
          nome: string
          tipo: 'texto' | 'data' | 'numero' | 'boolean'
          chave: string
          descricao: string | null
          escopo: 'global' | 'usuario'
          owner_user_id: string | null
          bloqueado: boolean
          valor: string | null
          valor_ext: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          nome: string
          tipo: 'texto' | 'data' | 'numero' | 'boolean'
          chave: string
          descricao?: string | null
          escopo: 'global' | 'usuario'
          owner_user_id?: string | null
          bloqueado?: boolean
          valor?: string | null
          valor_ext?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          nome?: string
          tipo?: 'texto' | 'data' | 'numero' | 'boolean'
          chave?: string
          descricao?: string | null
          escopo?: 'global' | 'usuario'
          owner_user_id?: string | null
          bloqueado?: boolean
          valor?: string | null
          valor_ext?: string | null
          created_at?: string
          updated_at?: string
        }
      }
    }
  }
}