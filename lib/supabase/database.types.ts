// Generated from the local migrated public schema with Supabase CLI 2.122.0.
export type Json = string | number | boolean | null | {
    [key: string]: Json | undefined;
} | Json[];
export type Database = {
    "public": {
        Tables: {
            "columns": {
                Row: {
                    "created_at": string;
                    "id": string;
                    "name": string;
                    "position": number;
                    "project_id": string;
                    "stage": string;
                    "updated_at": string;
                };
                ComputedFields: never;
                Insert: {
                    "created_at"?: string;
                    "id"?: string;
                    "name": string;
                    "position"?: number;
                    "project_id": string;
                    "stage": string;
                    "updated_at"?: string;
                };
                Update: {
                    "created_at"?: string;
                    "id"?: string;
                    "name"?: string;
                    "position"?: number;
                    "project_id"?: string;
                    "stage"?: string;
                    "updated_at"?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: "columns_project_id_fkey";
                        columns: [
                            "project_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "projects";
                        referencedColumns: [
                            "id"
                        ];
                    }
                ];
            };
            "project_assets": {
                Row: {
                    "byte_size": number;
                    "comment_id": string | null;
                    "created_at": string;
                    "height": number;
                    "id": string;
                    "mime_type": string;
                    "object_path": string;
                    "project_id": string;
                    "status": string;
                    "task_id": string | null;
                    "width": number;
                };
                ComputedFields: never;
                Insert: {
                    "byte_size": number;
                    "comment_id"?: string | null;
                    "created_at"?: string;
                    "height": number;
                    "id": string;
                    "mime_type"?: string;
                    "object_path": string;
                    "project_id": string;
                    "status"?: string;
                    "task_id"?: string | null;
                    "width": number;
                };
                Update: {
                    "byte_size"?: number;
                    "comment_id"?: string | null;
                    "created_at"?: string;
                    "height"?: number;
                    "id"?: string;
                    "mime_type"?: string;
                    "object_path"?: string;
                    "project_id"?: string;
                    "status"?: string;
                    "task_id"?: string | null;
                    "width"?: number;
                };
                Relationships: [
                    {
                        foreignKeyName: "project_assets_project_id_fkey";
                        columns: [
                            "project_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "projects";
                        referencedColumns: [
                            "id"
                        ];
                    }
                ];
            };
            "projects": {
                Row: {
                    "cancellation_reason": string | null;
                    "created_at": string;
                    "description": string | null;
                    "description_content": Json | null;
                    "id": string;
                    "is_hidden": boolean;
                    "is_published": boolean;
                    "name": string;
                    "objectives_content": Json | null;
                    "position": number;
                    "repository_url": string | null;
                    "slug": string;
                    "status": string;
                    "updated_at": string;
                };
                ComputedFields: never;
                Insert: {
                    "cancellation_reason"?: string | null;
                    "created_at"?: string;
                    "description"?: string | null;
                    "description_content"?: Json | null;
                    "id"?: string;
                    "is_hidden"?: boolean;
                    "is_published"?: boolean;
                    "name": string;
                    "objectives_content"?: Json | null;
                    "position"?: number;
                    "repository_url"?: string | null;
                    "slug": string;
                    "status"?: string;
                    "updated_at"?: string;
                };
                Update: {
                    "cancellation_reason"?: string | null;
                    "created_at"?: string;
                    "description"?: string | null;
                    "description_content"?: Json | null;
                    "id"?: string;
                    "is_hidden"?: boolean;
                    "is_published"?: boolean;
                    "name"?: string;
                    "objectives_content"?: Json | null;
                    "position"?: number;
                    "repository_url"?: string | null;
                    "slug"?: string;
                    "status"?: string;
                    "updated_at"?: string;
                };
                Relationships: [
                ];
            };
            "task_comments": {
                Row: {
                    "body": Json;
                    "created_at": string;
                    "id": string;
                    "is_public": boolean;
                    "task_id": string;
                    "updated_at": string;
                };
                ComputedFields: never;
                Insert: {
                    "body": Json;
                    "created_at"?: string;
                    "id": string;
                    "is_public"?: boolean;
                    "task_id": string;
                    "updated_at"?: string;
                };
                Update: {
                    "body"?: Json;
                    "created_at"?: string;
                    "id"?: string;
                    "is_public"?: boolean;
                    "task_id"?: string;
                    "updated_at"?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: "task_comments_task_id_fkey";
                        columns: ["task_id"];
                        isOneToOne: false;
                        referencedRelation: "tasks";
                        referencedColumns: ["id"];
                    }
                ];
            };
            "tasks": {
                Row: {
                    "archived_at": string | null;
                    "column_id": string;
                    "completed_on": string | null;
                    "created_at": string;
                    "description": string | null;
                    "description_content": Json | null;
                    "due_date": string | null;
                    "id": string;
                    "is_hidden": boolean;
                    "is_system": boolean;
                    "position": number;
                    "priority": string | null;
                    "project_id": string;
                    "tags": string[];
                    "title": string;
                    "updated_at": string;
                };
                ComputedFields: never;
                Insert: {
                    "archived_at"?: string | null;
                    "column_id": string;
                    "completed_on"?: string | null;
                    "created_at"?: string;
                    "description"?: string | null;
                    "description_content"?: Json | null;
                    "due_date"?: string | null;
                    "id"?: string;
                    "is_hidden"?: boolean;
                    "is_system"?: boolean;
                    "position"?: number;
                    "priority"?: string | null;
                    "project_id": string;
                    "tags"?: string[];
                    "title": string;
                    "updated_at"?: string;
                };
                Update: {
                    "archived_at"?: string | null;
                    "column_id"?: string;
                    "completed_on"?: string | null;
                    "created_at"?: string;
                    "description"?: string | null;
                    "description_content"?: Json | null;
                    "due_date"?: string | null;
                    "id"?: string;
                    "is_hidden"?: boolean;
                    "is_system"?: boolean;
                    "position"?: number;
                    "priority"?: string | null;
                    "project_id"?: string;
                    "tags"?: string[];
                    "title"?: string;
                    "updated_at"?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: "tasks_column_project_fkey";
                        columns: [
                            "column_id",
                            "project_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "columns";
                        referencedColumns: [
                            "id",
                            "project_id"
                        ];
                    },
                    {
                        foreignKeyName: "tasks_project_id_fkey";
                        columns: [
                            "project_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "projects";
                        referencedColumns: [
                            "id"
                        ];
                    }
                ];
            };
        };
        Views: {
            [_ in never]: never;
        };
        Functions: {
            "is_admin": {
                Args: Record<PropertyKey, never>;
                Returns: boolean;
            };
            "list_project_summaries": {
                Args: Record<PropertyKey, never>;
                Returns: {
                    "description": string;
                    "id": string;
                    "is_hidden": boolean;
                    "is_published": boolean;
                    "name": string;
                    "position": number;
                    "slug": string;
                    "status": string;
                }[];
            };
            "mutate_task_comment": {
                Args: {
                    "p_operation": string;
                    "p_project": string;
                    "p_task": string;
                    "p_comment": string;
                    "p_version"?: string;
                    "p_body"?: Json;
                    "p_public"?: boolean;
                };
                Returns: string;
            };
            "mutate_task": {
                Args: {
                    "p_before"?: string;
                    "p_column"?: string;
                    "p_description"?: string;
                    "p_description_content"?: Json;
                    "p_due_date"?: string;
                    "p_hidden"?: boolean;
                    "p_operation": string;
                    "p_priority"?: string;
                    "p_project": string;
                    "p_tags"?: string[];
                    "p_task": string;
                    "p_title"?: string;
                    "p_version"?: string;
                };
                Returns: string;
            };
            "project_cancellation_reasons": {
                Args: {
                    "project_ids": string[];
                };
                Returns: {
                    "cancellation_reason": string | null;
                    "id": string;
                    "updated_at": string;
                }[];
            };
        };
        Enums: {
            [_ in never]: never;
        };
        CompositeTypes: {
            [_ in never]: never;
        };
    };
};
type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;
type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];
export type Tables<DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"]) | {
    schema: keyof DatabaseWithoutInternals;
}, TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
} ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] & DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"]) : never = never> = DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
} ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] & DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
    Row: infer R;
} ? R : never : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"]) ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
    Row: infer R;
} ? R : never : never;
export type TablesInsert<DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"] | {
    schema: keyof DatabaseWithoutInternals;
}, TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
} ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] : never = never> = DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
} ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
    Insert: infer I;
} ? I : never : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"] ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
    Insert: infer I;
} ? I : never : never;
export type TablesUpdate<DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"] | {
    schema: keyof DatabaseWithoutInternals;
}, TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
} ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] : never = never> = DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
} ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
    Update: infer U;
} ? U : never : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"] ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
    Update: infer U;
} ? U : never : never;
export type Enums<DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"] | {
    schema: keyof DatabaseWithoutInternals;
}, EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
} ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"] : never = never> = DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
} ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName] : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"] ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions] : never;
export type CompositeTypes<PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"] | {
    schema: keyof DatabaseWithoutInternals;
}, CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
} ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"] : never = never> = PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
} ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName] : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"] ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions] : never;
export const Constants = {
    "public": {
        Enums: {}
    }
} as const;
