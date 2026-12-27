import { Layout } from "./layout";
import { Providers, useToolRoute } from "./provider";
import { HomeView } from "./views/home";
import { ToolView } from "./views/tool";

const CurrentView = () => {
  const { toolId } = useToolRoute();
  return toolId ? <ToolView toolId={toolId} /> : <HomeView />;
};

export const App = () => (
  <Providers>
    <Layout>
      <CurrentView />
    </Layout>
  </Providers>
);
