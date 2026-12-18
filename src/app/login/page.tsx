"use client";

import { useState } from "react";
import Link from "next/link";

export default function LoginPage() {
  const [error, setError] = useState<string | null>(null);

  // Check for error from URL query (server-side passed via searchParams would be better,
  // but we keep it client-side simple by checking localStorage set by redirect)
  const handleLogin = () => {
    const clientId = process.env.NEXT_PUBLIC_INSTAGRAM_CLIENT_ID;
    const redirectUri = process.env.NEXT_PUBLIC_INSTAGRAM_REDIRECT_URI;

    if (!clientId || !redirectUri) {
      setError(
        "Instagram OAuth is not configured. Please set INSTAGRAM_CLIENT_ID and INSTAGRAM_REDIRECT_URI in your .env file."
      );
      return;
    }

    const state = crypto.randomUUID();
    localStorage.setItem("oauth_state", state);

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      scope:
        "instagram_business_management,instagram_content_publish,pages_show_list,pages_read_engagement",
      response_type: "code",
      state,
    });

    window.location.href = `https://www.facebook.com/v21.0/dialog/oauth?${params.toString()}`;
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            Instagram Video Scheduler
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            Schedule and publish videos to your Instagram page
          </p>
        </div>

        <div className="mt-8 bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
          {error && (
            <div className="mb-4 p-3 rounded-md bg-red-50 text-sm text-red-700">
              {error}
            </div>
          )}

          <form className="space-y-6" onSubmit={(e) => {
            e.preventDefault();
            handleLogin();
          }}>
            <div>
              <label htmlFor="username" className="sr-only">
                Instagram account
              </label>
              <input
                id="username"
                type="text"
                className="appearance-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 focus:z-10 sm:text-sm"
                placeholder="Instagram username"
                disabled
              />
            </div>

            <div>
              <button
                type="submit"
                className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Log in with Instagram
              </button>
            </div>

            <p className="mt-4 text-center text-sm text-gray-600">
              Or{" "}
              <Link
                href="/dashboard"
                className="font-medium text-indigo-600 hover:text-indigo-500"
              >
                continue without login (demo mode)
              </Link>
            </p>
          </form>
        </div>

        <div className="mt-6">
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="px-2 bg-white text-gray-500">
                Requirements
              </span>
            </div>
          </div>
          <div className="mt-4 p-4 rounded-md bg-blue-50 text-sm text-blue-800">
            <p className="font-semibold mb-2">Important — Instagram API limits:</p>
            <ul className="list-disc list-inside space-y-1 text-blue-700">
              <li>
                You need an Instagram <strong>Business or Creator account</strong>
                connected to a Facebook Page.
              </li>
              <li>
                A Meta App with <strong>instagram_content_publish</strong> and
                <strong>instagram_business_management</strong> permissions.
              </li>
              <li>
                Video URLs must be publicly accessible so Instagram can fetch them.
              </li>
              <li>
                Personal Instagram accounts cannot use the Graph API for publishing.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}