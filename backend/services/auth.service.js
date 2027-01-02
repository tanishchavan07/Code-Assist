import bcrypt from "bcryptjs";
import { z } from "zod";
import User from "../models/User.js";
import { generateToken } from "../utils/token.js";

const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must contain at least 2 characters"),
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(8, "Password must contain at least 8 characters"),
});

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const registerUser = async (userData) => {
  // Validate request data
  const validation = registerSchema.safeParse(userData);

  if (!validation.success) {
    return {
      success: false,
      status: 400,
      message: validation.error.issues[0].message,
    };
  }

  const { name, email, password } = validation.data;

  // Check whether user already exists
  const existingUser = await User.findOne({ email });

  if (existingUser) {
    return {
      success: false,
      status: 409,
      message: "Email is already registered",
    };
  }

  // Hash password
  const hashedPassword = await bcrypt.hash(password, 12);

  // Create user
  const user = await User.create({
    name,
    email,
    password: hashedPassword,
  });

  return {
    success: true,
    status: 201,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt,
    },
  };
};

export const loginUser = async (credentials) => {
  // Validate request data
  const validation = loginSchema.safeParse(credentials);

  if (!validation.success) {
    return {
      success: false,
      status: 400,
      message: validation.error.issues[0].message,
    };
  }

  const { email, password } = validation.data;

  // Find user and explicitly include password (select: false in schema)
  const user = await User.findOne({ email: email.toLowerCase() }).select(
    "+password"
  );

  if (!user) {
    return {
      success: false,
      status: 401,
      message: "Invalid email or password",
    };
  }

  // Compare entered password with stored hash
  const isPasswordValid = await bcrypt.compare(password, user.password);

  if (!isPasswordValid) {
    return {
      success: false,
      status: 401,
      message: "Invalid email or password",
    };
  }

  // Generate JWT
  const { token, expiresIn } = generateToken(user._id);

  return {
    success: true,
    status: 200,
    token,
    expiresIn,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
    },
  };
};
