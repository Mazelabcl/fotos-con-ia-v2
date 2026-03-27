import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import MainMenu from "@/pages/main-menu";
import Home from "@/pages/home";
import BravectoVersion from "@/pages/bravecto";
import BravectoStart from "@/pages/bravecto-start";
import BravectoProcess from "@/pages/bravecto-process";
import AidentiyVersion from "@/pages/aidentiy";
import ActionFigure from "@/pages/action-figure";
import ActionFigureEnhanced from "@/pages/action-figure-enhanced";
import LabubuStyle from "@/pages/labubu-style";
import IrisBooth from "@/pages/iris-booth";
import IrisEnhanced from "@/pages/iris-enhanced";
import EventTouchscreen from "@/pages/event-touchscreen";
import EventExperience from "@/pages/event-experience";
import EventExperienceItems from "@/pages/event-experience-items";
import EventExperienceItemsName from "@/pages/event-experience-items-name";
import EventExperienceClient1 from "@/pages/event-experience-1";
import EventExperienceClient2 from "@/pages/event-experience-2";
import EventExperienceClient3 from "@/pages/event-experience-3";
import MobileUpload from "@/pages/mobile-upload";
import EventGallery from "@/pages/event-gallery";
import OperatorDownloads from "@/pages/operator-downloads";
import AdminGallery from "@/pages/admin-gallery";
import PublicGallery from "@/pages/public-gallery";
import AdminEventos from "@/pages/admin-eventos";
import EventGalleryPublic from "@/pages/event-gallery-public";
import BatchComposite from "@/pages/batch-composite";
import FormPhotoVideo from "@/pages/form-photo-video";
import FPVShare from "@/pages/fpv-share";
import FPVGallery from "@/pages/fpv-gallery";
import EventDynamic from "@/pages/event-dynamic";
import AdminEventosV2 from "@/pages/admin-eventos-v2";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={MainMenu} />
      {/* Dynamic event route - loads config by event code */}
      <Route path="/event/:eventCode" component={EventDynamic} />
      <Route path="/primer" component={Home} />
      <Route path="/bravecto" component={BravectoStart} />
      <Route path="/bravecto-original" component={BravectoVersion} />
      <Route path="/bravecto-process" component={BravectoProcess} />
      <Route path="/aidentiy" component={AidentiyVersion} />
      <Route path="/action-figure" component={ActionFigure} />
      <Route path="/action-figure-enhanced" component={ActionFigureEnhanced} />
      <Route path="/labubu-style" component={LabubuStyle} />
      <Route path="/iris-booth" component={IrisBooth} />
      <Route path="/iris-enhanced" component={IrisEnhanced} />
      <Route path="/event-touchscreen" component={EventTouchscreen} />
      <Route path="/event-experience" component={EventExperience} />
      <Route path="/event-experience-items" component={EventExperienceItems} />
      <Route path="/event-experience-items-name" component={EventExperienceItemsName} />
      <Route path="/event-experience-1" component={EventExperienceClient1} />
      <Route path="/event-experience-2" component={EventExperienceClient2} />
      <Route path="/event-experience-3" component={EventExperienceClient3} />
      <Route path="/mobile-upload" component={MobileUpload} />
      <Route path="/event-gallery" component={EventGallery} />
      <Route path="/operator-downloads" component={OperatorDownloads} />
      <Route path="/admin/gallery" component={AdminGallery} />
      <Route path="/admin/eventos" component={AdminEventosV2} />
      <Route path="/admin/eventos-legacy" component={AdminEventos} />
      <Route path="/gallery/:eventCode" component={PublicGallery} />
      <Route path="/gallery/event/:eventCode" component={EventGalleryPublic} />
      <Route path="/batch-composite" component={BatchComposite} />
      <Route path="/form-photo-video" component={FormPhotoVideo} />
      <Route path="/fpv-gallery" component={FPVGallery} />
      <Route path="/fpv-share/:transformationId" component={FPVShare} />
      <Route path="/main-menu" component={MainMenu} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
