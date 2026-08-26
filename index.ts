import "react-native-gesture-handler";
import { registerRootComponent } from "expo";

// Must precede the screen imports: seeding the store is a side effect of
// this import, and it has to land before React renders.
import "./src/lib/embedBoot";

import App from "./App";
import EmbedScreen from "./src/components/screens/EmbedScreen";
import { IS_EMBED } from "./src/lib/embed";

// `?embed=1` serves the renderer on its own out of the same static export.
// Chosen at the root so the full app's tree — and its splash, caches and
// persisted-state hydration — is never constructed in an embed.
registerRootComponent(IS_EMBED ? EmbedScreen : App);
