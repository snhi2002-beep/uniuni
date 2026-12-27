import { db } from "../../prisma/db";

export interface GoogleProfile {
  sub: string;
  email: string;
  name: string;
  picture: string;
}

export const addUser = async (profile: GoogleProfile) => {
  return db.orm.public.User.upsert({
    create: {
      googleId: profile.sub,
      email: profile.email,
      name: profile.name,
      picture: profile.picture,
    },

    update: {
      email: profile.email,
      name: profile.name,
      picture: profile.picture,
    },

    conflictOn: {
      googleId: profile.sub,
    },
  });
};
