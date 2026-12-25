-- AlterTable
ALTER TABLE "workspaces" ADD COLUMN     "task_count_revision" UUID NOT NULL DEFAULT gen_random_uuid();
