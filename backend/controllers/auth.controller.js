import {
  registerUser as registerUserService,
  loginUser as loginUserService,
} from "../services/auth.service.js";
import {
  generateOAuthState,
  buildGithubAuthUrl,
  exchangeCodeForAccessToken,
  fetchGithubUser,
  saveGithubAccount,
} from "../services/github.service.js";

import { getCookieOptions, getCookieMaxAge } from "../utils/token.js";

export const registerUser = async (req, res, next) => {
  try {
    const result = await registerUserService(req.body);

    if (!result.success) {
      return res.status(result.status).json({
        success: false,
        message: result.message,
      });
    }

    return res.status(201).json({
      success: true,
      message: "Registration successful",
      user: result.user,
    });
  } catch (error) {
    next(error);
  }
};

export const loginUser = async (req, res, next) => {
  try {
    const result = await loginUserService(req.body);

    if (!result.success) {
      return res.status(result.status).json({
        success: false,
        message: result.message,
      });
    }

    // Store JWT in HTTP-only cookie
    res.cookie("token", result.token, {
      ...getCookieOptions(),
      maxAge: getCookieMaxAge(result.expiresIn),
    });

    return res.status(200).json({
      success: true,
      message: "Login successful",
      user: result.user,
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
  const state = generateOAuthState();

  // Store state temporarily to verify the callback
  res.cookie("github_oauth_state", state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 10 * 60 * 1000,
    path: "/api/auth/github/callback",
  });

  const githubUrl = buildGithubAuthUrl(state);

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
    const accessToken = await exchangeCodeForAccessToken(code);

    if (!accessToken) {
      return res.status(400).json({
        success: false,
        message: "Failed to connect GitHub account",
      });
    }

    // Get GitHub user details
    const githubUser = await fetchGithubUser(accessToken);

    if (!githubUser) {
      return res.status(400).json({
        success: false,
        message: "Failed to fetch GitHub user",
      });
    }

    // Update logged-in Code Assist user
    await saveGithubAccount(req.user.id, githubUser, accessToken);

    return res.redirect(
      `${process.env.FRONTEND_URL}/dashboard?github=connected`
    );
  } catch (error) {
    next(error);
  }
};
