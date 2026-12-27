import { db } from "../../prisma/db";

export const findUserById = async (id: string) => {
  return db.orm.public.User
    .whereUnique({ id })
    .first();
};
