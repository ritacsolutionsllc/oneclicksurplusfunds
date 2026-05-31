import { useAuth } from "@/lib/AuthContext";
import { isStarter, isPro, isAgency } from "@/lib/plan";

const TIER_ORDER = ["free", "starter", "pro", "agency"];

// Normalizes a raw plan key like "pro_monthly" / "agency_annual" to a base tier.
function baseTier(plan) {
  if (isAgency(plan)) return "agency";
  if (isPro(plan)) return "pro";
  if (isStarter(plan)) return "starter";
  return "free";
}

function meetsRequirement(userPlan, requiredTier) {
  const userLevel = TIER_ORDER.indexOf(baseTier(userPlan));
  const requiredLevel = TIER_ORDER.indexOf(requiredTier.toLowerCase());
  return userLevel >= requiredLevel;
}

/**
 * PlanGate — renders children only if the user meets the required tier.
 * Otherwise shows an upgrade prompt.
 */
export default function PlanGate({ children, requiredTier = "pro", feature = "This feature" }) {
  const { user, isLoadingAuth } = useAuth();

  if (isLoadingAuth) return null;

  const plan = user?.plan || "free";
  const allowed = meetsRequirement(plan, requiredTier);

  if (allowed) return children;

  const tierLabel = requiredTier.charAt(0).toUpperCase() + requiredTier.slice(1);

  return (
    <div className="flex flex-col items-center justify-center min-h-[50vh] text-center px-6 py-16">
      <div className="text-4xl mb-4">🔒</div>
      <h2 className="font-display text-2xl font-bold mb-2">{feature} requires {tierLabel}</h2>
      <p className="text-muted-foreground mb-6 max-w-md">
        Upgrade to {tierLabel} to unlock {feature} and all premium recovery tools.
      </p>
      <a
        href="/upgrade"
        className="inline-flex items-center justify-center px-6 py-2.5 bg-primary text-primary-foreground rounded-md font-semibold hover:bg-primary/90 transition"
      >
        Upgrade to {tierLabel} →
      </a>
    </div>
  );
}