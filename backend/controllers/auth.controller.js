
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { z } from "zod";
import crypto from "crypto";

const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must contain at least 2 characters"),
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(8, "Password must contain at least 8 characters"),
});

export const registerUser = async (req, res, next) => {
  try {
    // Validate request data
    const validation = registerSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: validation.error.issues[0].message,
      });
    }

    const { name, email, password } = validation.data;

    // Check whether user already exists
    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email is already registered",
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create user
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
    });

    return res.status(201).json({
      success: true,
      message: "Registration successful",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

const getCookieOptions = () => ({
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
});

const getCookieMaxAge = (expiresIn) => {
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

export const loginUser = async (req, res, next) => {
  try {
    // Validate request data
    const validation = loginSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: validation.error.issues[0].message,
      });
    }

    const { email, password } = validation.data;

    // Find user and explicitly include password (select: false in schema)
    const user = await User.findOne({ email: email.toLowerCase() }).select(
      "+password"
    );

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    // Compare entered password with stored hash
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    // Generate JWT
    const expiresIn = process.env.JWT_EXPIRES_IN || "7d";
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn,
    });

    // Store JWT in HTTP-only cookie
    res.cookie("token", token, {
      ...getCookieOptions(),
      maxAge: getCookieMaxAge(expiresIn),
    });

    return res.status(200).json({
      success: true,
      message: "Login successful",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const logoutUser = (req, res) => {
  res.clearCookie("token", getCookieOptions());

  return res.status(200).json({
    success: true,
    message: "Logout successful",
  });
};


export const connectGithub = (req, res) => {
  const state = crypto.randomBytes(32).toString("hex");

  // Store state temporarily to verify the callback
  res.cookie("github_oauth_state", state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 10 * 60 * 1000,
    path: "/api/auth/github/callback",
  });

  const params = new URLSearchParams({
    client_id: process.env.GITHUB_CLIENT_ID,
    redirect_uri: process.env.GITHUB_CALLBACK_URL,
    scope: "read:user user:email repo",
    state,
  });

  const githubUrl =
    `https://github.com/login/oauth/authorize?${params.toString()}`;

  res.redirect(githubUrl);
};



export const githubCallback = async (req, res, next) => {
  try {
    const { code, state } = req.query;

    // Verify OAuth state
    const savedState = req.cookies.github_oauth_state;

    if (!state || !savedState || state !== savedState) {
      return res.status(400).json({
        success: false,
        message: "Invalid OAuth state",
      });
    }

    // Clear temporary state cookie
    res.clearCookie("github_oauth_state", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/api/auth/github/callback",
    });

    if (!code) {
      return res.status(400).json({
        success: false,
        message: "GitHub authorization code missing",
      });
    }

    // Exchange code for GitHub access token
    const tokenResponse = await fetch(
      "https://github.com/login/oauth/access_token",
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          client_id: process.env.GITHUB_CLIENT_ID,
          client_secret: process.env.GITHUB_CLIENT_SECRET,
          code,
          redirect_uri: process.env.GITHUB_CALLBACK_URL,
        }),
      }
    );

    const tokenData = await tokenResponse.json();

    if (!tokenResponse.ok || tokenData.error || !tokenData.access_token) {
      return res.status(400).json({
        success: false,
        message: "Failed to connect GitHub account",
      });
    }

    // Get GitHub user details
    const githubResponse = await fetch(
      "https://api.github.com/user",
      {
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
          Accept: "application/vnd.github+json",
        },
      }
    );

    if (!githubResponse.ok) {
      return res.status(400).json({
        success: false,
        message: "Failed to fetch GitHub user",
      });
    }

    const githubUser = await githubResponse.json();

    // Update logged-in Code Assist user
    await User.findByIdAndUpdate(req.user.id, {
      githubId: String(githubUser.id),
      githubUsername: githubUser.login,
      githubAccessToken: tokenData.access_token,
      isGithubConnected: true,
    });

    return res.redirect(
      `${process.env.FRONTEND_URL}/dashboard?github=connected`
    );
  } catch (error) {
    next(error);
  }
};
