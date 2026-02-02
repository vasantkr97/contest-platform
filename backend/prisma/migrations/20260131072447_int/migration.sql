/*
  Warnings:

  - Changed the type of `correct_option_index` on the `mcq_question` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- AlterTable
ALTER TABLE "mcq_question" DROP COLUMN "correct_option_index",
ADD COLUMN     "correct_option_index" INTEGER NOT NULL;
