/*
  Warnings:

  - Changed the type of `selected_option_index` on the `mcq_submission` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- AlterTable
ALTER TABLE "mcq_submission" DROP COLUMN "selected_option_index",
ADD COLUMN     "selected_option_index" INTEGER NOT NULL;
