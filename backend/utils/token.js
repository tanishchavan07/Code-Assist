import jwt from "jsonwebtoken";

export const getCookieOptions = () => ({
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
});

export const getCookieMaxAge = (expiresIn) => {
  const match = /^(\d+)([smhd])$/.exec(String(expiresIn || "7d").trim());
  if (!match) return 7 * 24 * 60 * 60 * 1000;

  const amount = Number(match[1]);
  const units = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };

  return amount * units[match[2]];
};

export const generateToken = (userId) => {
  const expiresIn = process.env.JWT_EXPIRES_IN || "7d";
  const token = jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn,
  });

  return { token, expiresIn };
};
