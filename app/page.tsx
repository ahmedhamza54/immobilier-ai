"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type PriceResponse = {
  price?: number | string;
  result?: number | string;
  value?: number | string;
  prediction?: number | string;
};

// Changed locale from 'en-US' to 'fr-FR' for French number formatting
const currency = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
const randomPrice = () => Math.floor(225000 + Math.random() * 975000);

const normalizePrice = (value?: number | string | null) => {
  if (value === null || value === undefined) return null;
  if (typeof value === "number" && Number.isFinite(value)) return value;
  const numeric = parseFloat(
    value
      .toString()
      .replace(/[,$]/g, "")
      .trim(),
  );
  return Number.isFinite(numeric) ? numeric : null;
};

const buildPrompt = ({
  numBedrooms,
  numBathrooms,
  areaSqft,
  location,
}: {
  numBedrooms: string;
  numBathrooms: string;
  areaSqft: string;
  location: string;
}) => {
  const pieces = [
    `num_bedrooms: ${numBedrooms || "?"}`,
    `num_bathrooms: ${numBathrooms || "?"}`,
    `area_sqft: ${areaSqft || "?"}`,
    `location: ${location || "?"}`,
  ];

  return pieces.join("\n");
};

export default function Home() {
  const [numBedrooms, setNumBedrooms] = useState("");
  const [numBathrooms, setNumBathrooms] = useState("");
  const [areaSqft, setAreaSqft] = useState("");
  const [location, setLocation] = useState("");
  const [imageName, setImageName] = useState<string | null>(null);

  const [displayPrice, setDisplayPrice] = useState<string | null>(null);
  const [finalPrice, setFinalPrice] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const tickerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const prompt = useMemo(
    () =>
      buildPrompt({
        numBedrooms,
        numBathrooms,
        areaSqft,
        location,
      }),
    [areaSqft, location, numBathrooms, numBedrooms],
  );

  const stopTicker = () => {
    if (tickerRef.current) {
      clearInterval(tickerRef.current);
      tickerRef.current = null;
    }
  };

  const startTicker = () => {
    stopTicker();
    setDisplayPrice(currency.format(randomPrice()));
    tickerRef.current = setInterval(() => {
      setDisplayPrice(currency.format(randomPrice()));
    }, 70);
  };

  useEffect(
    () => () => {
      stopTicker();
    },
    [],
  );

  const handleImage = async (file: File | null) => {
    if (!file) {
      setImageName(null);
      return;
    }

    setImageName(file.name);
  };

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setFinalPrice(null);
    setIsLoading(true);
    startTicker();

    try {
      const response = await fetch("/api/model", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });

      if (!response.ok) {
        const message = await response.text();
        throw new Error(
          message ||
            "Le modèle n'a pas renvoyé de réponse. Merci de réessayer.",
        );
      }

      const data: PriceResponse = await response.json();
      const parsed =
        normalizePrice(data.price) ??
        normalizePrice(data.prediction) ??
        normalizePrice(data.result) ??
        normalizePrice(data.value);

      if (parsed === null) {
        throw new Error("Impossible de lire un prix dans la réponse.");
      }

      setFinalPrice(parsed);
      setDisplayPrice(currency.format(parsed));
    } catch (err) {
      console.error(err);
      setError(
        err instanceof Error
          ? err.message
          : "La prédiction a échoué. Merci de réessayer.",
      );
      stopTicker();
    } finally {
      stopTicker();
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-slate-50">
      <div className="mx-auto flex max-w-5xl flex-col gap-8 px-6 py-12 lg:px-10 lg:py-14">
        <header className="flex flex-col gap-3">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-300">
            Modèle de valeur immobilière
          </p>
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
            Estimez le prix d&apos;un bien
          </h1>
        </header>

        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <form
            onSubmit={onSubmit}
            className="rounded-3xl border border-white/10 bg-white/5 p-6 shadow-2xl shadow-emerald-950/30 backdrop-blur"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="flex flex-col gap-2 text-sm text-slate-200">
                <span className="flex items-center justify-between">
                  Nombre de chambres
                  <span className="text-xs text-slate-400">entier</span>
                </span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={numBedrooms}
                  onChange={(e) => setNumBedrooms(e.target.value)}
                  className="rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-base text-white outline-none ring-2 ring-transparent transition focus:border-emerald-400/60 focus:ring-emerald-400/30"
                  placeholder="ex : 3"
                  required
                />
              </label>

              <label className="flex flex-col gap-2 text-sm text-slate-200">
                <span className="flex items-center justify-between">
                  Nombre de salles de bain
                  <span className="text-xs text-slate-400">
                    entier ou décimal
                  </span>
                </span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={numBathrooms}
                  onChange={(e) => setNumBathrooms(e.target.value)}
                  className="rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-base text-white outline-none ring-2 ring-transparent transition focus:border-emerald-400/60 focus:ring-emerald-400/30"
                  placeholder="ex : 1.5"
                  required
                />
              </label>

              <label className="flex flex-col gap-2 text-sm text-slate-200">
                <span className="flex items-center justify-between">
                  Surface (pieds carrés)
                  <span className="text-xs text-slate-400">numérique</span>
                </span>
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  value={areaSqft}
                  onChange={(e) => setAreaSqft(e.target.value)}
                  className="rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-base text-white outline-none ring-2 ring-transparent transition focus:border-emerald-400/60 focus:ring-emerald-400/30"
                  placeholder="ex : 1800"
                  required
                />
              </label>

              <label className="flex flex-col gap-2 text-sm text-slate-200">
                <span className="flex items-center justify-between">
                  Localisation (code postal ou lat/long)
                  <span className="text-xs text-slate-400">texte</span>
                </span>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-base text-white outline-none ring-2 ring-transparent transition focus:border-emerald-400/60 focus:ring-emerald-400/30"
                  placeholder='ex : "M5V 2T6" ou "43.6, -79.39"'
                  required
                />
              </label>
            </div>

            <div className="mt-5 grid gap-3">
              <label
                htmlFor="photo"
                className="flex cursor-pointer flex-col gap-2 rounded-2xl border border-dashed border-emerald-400/50 bg-emerald-400/5 px-4 py-3 transition hover:border-emerald-300/80 hover:bg-emerald-400/10"
              >
                <span className="flex items-center justify-between text-sm text-emerald-100">
                  Photo extérieure (optionnelle)
                </span>
                <input
                  id="photo"
                  name="photo"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(event) =>
                    handleImage(event.target.files?.[0] ?? null)
                  }
                />
                <div className="flex items-center gap-3 text-sm text-slate-100">
                  <div className="h-10 w-10 rounded-xl bg-emerald-400/20" />
                  <div className="flex flex-col">
                    <span className="font-medium">
                      {imageName || "Déposez ou sélectionnez une photo"}
                    </span>
                    <span className="text-xs text-emerald-200">
                      Affichage uniquement ; non inclus dans la requête
                    </span>
                  </div>
                </div>
              </label>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={isLoading}
                className="flex items-center justify-center gap-2 rounded-full bg-emerald-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isLoading ? "Calcul en cours..." : "Estimer le prix"}
              </button>
              {error && <span className="text-sm text-rose-200">{error}</span>}
            </div>
          </form>

          <div className="flex flex-col gap-4 rounded-3xl border border-white/10 bg-black/50 p-6 shadow-2xl shadow-black/40">
            <div className="flex items-center justify-between">
              <div className="flex flex-col gap-1">
                <p className="text-xs uppercase tracking-[0.25em] text-emerald-300">
                  Prédiction
                </p>
                <p className="text-lg text-slate-200">
                  Animation en attendant la réponse
                </p>
              </div>
              <div className="h-10 w-10 rounded-2xl bg-emerald-400/20" />
            </div>

            <div className="rounded-2xl border border-emerald-400/40 bg-emerald-400/5 p-6 text-center">
              <p className="text-sm uppercase tracking-[0.3em] text-emerald-200">
                Prix estimé
              </p>
              <div className="mt-2 text-4xl font-semibold text-emerald-300 sm:text-5xl">
                {displayPrice || "—"}
              </div>
              <p className="mt-2 text-xs text-emerald-100">
                {isLoading
                  ? "Génération..."
                  : finalPrice
                    ? "Estimation terminée"
                    : "Cliquez sur estimer pour commencer"}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}