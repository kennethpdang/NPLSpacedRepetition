import { InternalLink, useCurrentLocation } from "./routing";
import { AuthLayout } from "./screens/AuthLayout";
import { HomePage } from "./screens/HomePage";
import { ResetPasswordPage } from "./screens/ResetPasswordPage";
import { SignInPage } from "./screens/SignInPage";
import { TrainerPage } from "./screens/TrainerPage";

// The site's pages:
//   /                the home page
//   /sign-in         sign in, create an account, or ask for a password reset email
//   /reset-password  choose a new password from a reset email
//   /app             the trainer
export function Root() {
    const location = useCurrentLocation();
    if (location.pathname === "/") {
        return <HomePage search={location.search} />;
    }
    if (location.pathname === "/app") {
        return <TrainerPage />;
    }
    if (location.pathname === "/sign-in") {
        return <SignInPage key={location.search} search={location.search} />;
    }
    if (location.pathname === "/reset-password") {
        return <ResetPasswordPage search={location.search} />;
    }
    return (
        <AuthLayout title="Page not found" lead="There's nothing at this address.">
            <InternalLink to="/" className="primary-button wide">Go to the home page</InternalLink>
        </AuthLayout>
    );
}
