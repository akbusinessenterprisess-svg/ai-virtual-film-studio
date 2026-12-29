import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { AuthGate } from "./components/AuthGate";
import {
  Aperture, Box, Camera, Check, ChevronDown, Clapperboard,
  Cloud, Film, FolderOpen, Image, Layers3, LayoutDashboard,
  MonitorPlay, Moon, Play, Plus, Settings, Shirt, Sparkles, Square,
  Upload, UserRound, WandSparkles, X, Trash2,
} from "lucide-react";
import { addDoc, collection, deleteDoc, doc, onSnapshot, query, serverTimestamp, where } from "firebase/firestore";
import { auth, db } from "./lib/firebase";

type Section = "Overview" | "Live Camera" | "Video Editor" | "Backgrounds" | "Costumes" | "Characters" | "3D Props" | "AI Effects" | "My Projects" | "Settings";
type Project = { id: string; name: string; type: string; updated: string; status: string };

const nav: { label: Section; icon: typeof LayoutDashboard }[] = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Live Camera", icon: Camera },
  { label: "Video Editor", icon: Clapperboard },
  { label: "Backgrounds", icon: Image },
  { label: "Costumes", icon: Shirt },
  { label: "Characters", icon: UserRound },
  { label: "3D Props", icon: Box },
  { label: "AI Effects", icon: WandSparkles },
  { label: "My Projects", icon: FolderOpen },
  { label: "Settings", icon: Settings },
];

const initialProjects: Project[] = [];

const descriptions: Record<Section, string> = {
  Overview: "Your creative workspace for virtual production.",
  "Live Camera": "Connect a camera, preview your shot and record source footage.",
  "Video Editor": "Prepare scenes for editing and cloud AI processing.",
  Backgrounds: "Choose or upload a virtual environment for your scene.",
  Costumes: "Plan character wardrobe transformations using reference images.",
  Characters: "Organize character profiles and visual references.",
  "3D Props": "Build your scene with virtual objects and set pieces.",
  "AI Effects": "Prepare AI transformation instructions for a future processing connection.",
  "My Projects": "All your virtual film projects in one workspace.",
  Settings: "Application preferences and integration status.",
};

function StudioApp() {
  const [section, setSection] = useState<Section>("Overview");
  const [projects, setProjects] = useState<Project[]>(initialProjects);
  const [projectName, setProjectName] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [notice, setNotice] = useState("Welcome to your virtual production workspace.");
  const [recording, setRecording] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [quality, setQuality] = useState("1080p preview");
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

  useEffect(() => {
    const currentUser = auth?.currentUser;
    if (!db || !currentUser) {
      setNotice("Cloud project storage is unavailable. Sign in again or check Firebase configuration.");
      return;
    }
    const projectsQuery = query(collection(db, "projects"), where("ownerId", "==", currentUser.uid));
    return onSnapshot(projectsQuery, (snapshot) => {
      const saved = snapshot.docs.map((item) => {
        const data = item.data();
        return { id: item.id, name: String(data.name || "Untitled project"), type: String(data.type || "Film project"), updated: "Saved in cloud", status: String(data.status || "Draft") };
      });
      setProjects(saved);
    }, (error) => setNotice(`Cloud project sync error: ${error.message}`));
  }, []);

  async function startCamera() {
    setCameraError("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("Camera access requires HTTPS or localhost and a supported browser.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30 } },
        audio: true,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraOn(true);
      setNotice("Camera connected. This is a live source preview, not an AI-transformed feed.");
    } catch (error) {
      setCameraError(error instanceof Error ? error.message : "Unable to access camera.");
    }
  }

  function stopCamera() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraOn(false);
    setRecording(false);
  }

  function startRecording() {
    const stream = streamRef.current;
    if (!stream) return;
    if (!("MediaRecorder" in window)) {
      setCameraError("This browser does not support MediaRecorder.");
      return;
    }
    chunksRef.current = [];
    const preferred = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"];
    const mimeType = preferred.find((type) => MediaRecorder.isTypeSupported(type));
    const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    recorder.ondataavailable = (event) => { if (event.data.size) chunksRef.current.push(event.data); };
    recorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "video/webm" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `virtual-studio-recording-${Date.now()}.webm`;
      link.click();
      URL.revokeObjectURL(url);
      setNotice("Recording downloaded locally. Cloud upload and AI rendering will be added in a later milestone.");
    };
    recorderRef.current = recorder;
    recorder.start();
    setRecording(true);
    setNotice("Recording started.");
  }

  function stopRecording() {
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
    setRecording(false);
  }

  async function createProject() {
    const name = projectName.trim();
    const currentUser = auth?.currentUser;
    if (!name || !db || !currentUser) { setNotice("Cannot save project: cloud database or signed-in account is unavailable."); return; }
    try {
      await addDoc(collection(db, "projects"), { ownerId: currentUser.uid, name, type: "Film project", status: "Draft", createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      setProjectName(""); setShowCreate(false); setSection("My Projects");
      setNotice(`“${name}” has been saved to your private Firestore project library.`);
    } catch (error) { setNotice(`Project could not be saved: ${error instanceof Error ? error.message : "Unknown error"}`); }
  }

  async function removeProject(projectId: string) {
    if (!db) return;
    try { await deleteDoc(doc(db, "projects", projectId)); setNotice("Project deleted from your cloud library."); }
    catch (error) { setNotice(`Could not delete project: ${error instanceof Error ? error.message : "Unknown error"}`); }
  }


  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><Aperture size={22} /></div>
          <div><strong>VIRTUAL FILM</strong><span>STUDIO <i>AI</i></span></div>
        </div>
        <button className="workspace-switch"><span className="workspace-dot" /> Personal workspace <ChevronDown size={14} /></button>
        <div className="nav-label">WORKSPACE</div>
        <nav>{nav.map(({ label, icon: Icon }) => (
          <button key={label} className={section === label ? "nav-item active" : "nav-item"} onClick={() => setSection(label)}>
            <Icon size={17} /><span>{label}</span>{label === "AI Effects" && <span className="soon-dot" />}
          </button>
        ))}</nav>
        <div className="sidebar-bottom">
          <div className="cloud-card"><Cloud size={17} /><div><b>Cloud workspace</b><small>AI processing not connected</small></div><span className="status-dot" /></div>
          <div className="profile"><div className="avatar">DB</div><div><b>Digital Business AI</b><small>Studio owner</small></div><Settings size={16} /></div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumbs">Workspace <span>/</span> <b>{section}</b></div>
          <div className="top-actions"><span className="plan-pill"><span /> Prototype workspace</span><button className="icon-button" title="Appearance"><Moon size={17} /></button><button className="user-button"><div className="avatar small">DB</div><ChevronDown size={14} /></button></div>
        </header>

        <div className="page-content">
          <div className="page-heading">
            <div><div className="eyebrow">DIGITAL BUSINESS AI TECHNOLOGIES</div><h1>{section === "Overview" ? "Your virtual production studio." : section}</h1><p>{descriptions[section]}</p></div>
            <button className="primary-button" onClick={() => setShowCreate(true)}><Plus size={17} /> New project</button>
          </div>

          {notice && <div className="notice"><Sparkles size={15} /><span>{notice}</span><button onClick={() => setNotice("")} aria-label="Dismiss notice"><X size={14} /></button></div>}

          {section === "Overview" && <>
            <div className="hero-panel">
              <div className="hero-copy"><div className="live-tag"><span /> VIRTUAL PRODUCTION WORKSPACE</div><h2>Make the scene<br /><em>you imagine.</em></h2><p>Record your footage, plan your virtual set and prepare scenes for AI-powered post-production.</p><div className="hero-actions"><button className="primary-button" onClick={() => setSection("Live Camera")}><Camera size={17} /> Open live camera</button><button className="secondary-button" onClick={() => setShowCreate(true)}><Plus size={17} /> Create project</button></div></div>
              <div className="hero-art"><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="lens"><Aperture size={82} strokeWidth={1} /></div><div className="art-caption"><span>01 / VIRTUAL SET</span><b>YOUR WORLD. YOUR FRAME.</b></div></div>
            </div>
            <div className="stats-grid"><Stat icon={<Film />} label="Projects" value={String(projects.length).padStart(2, "0")} /><Stat icon={<Layers3 />} label="Studio modules" value="10" /><Stat icon={<Cloud />} label="Cloud AI" value="Not linked" /><Stat icon={<MonitorPlay />} label="Export target" value="Up to 8K*" /></div>
            <div className="section-row"><div><h3>Production modules</h3><p>Choose a workspace to continue.</p></div><button className="text-button" onClick={() => setSection("Video Editor")}>Open editor <span>↗</span></button></div>
            <div className="module-grid">{nav.slice(1, 9).map(({ label, icon: Icon }, i) => <button className="module-card" key={label} onClick={() => setSection(label)}><div className={`module-icon tone-${i % 4}`}><Icon size={20} /></div><b>{label}</b><span>{i === 0 ? "Camera preview & recording" : i === 1 ? "Arrange your video scenes" : i === 2 ? "Build your virtual world" : i === 3 ? "Plan character wardrobe" : i === 4 ? "Save visual identities" : i === 5 ? "Add objects to your set" : i === 6 ? "AI transformation workspace" : "Your production assets"}</span><i>Open workspace ↗</i></button>)}</div>
            <div className="section-row"><div><h3>Recent projects</h3><p>Pick up where you left off.</p></div><button className="text-button" onClick={() => setSection("My Projects")}>View all <span>↗</span></button></div>
            <ProjectList projects={projects.slice(0, 3)} onDelete={removeProject} />
            <p className="footnote">*8K is a planned export target. Actual capture and rendering require compatible hardware and a connected processing service.</p>
          </>}

          {section === "Live Camera" && <div className="studio-layout">
            <div className="preview-panel"><div className="panel-top"><span><span className="record-dot" /> CAMERA PREVIEW</span><span className="muted-label">SOURCE FEED</span></div><div className="camera-stage">{cameraOn ? <video ref={videoRef} autoPlay muted playsInline /> : <div className="camera-placeholder"><Camera size={42} /><b>Your camera preview appears here</b><span>Allow camera and microphone access to begin.</span></div>}</div><div className="camera-controls"><button className="primary-button" onClick={cameraOn ? stopCamera : startCamera}>{cameraOn ? <Square size={15} /> : <Camera size={15} />}{cameraOn ? "Stop camera" : "Connect camera"}</button><button className={recording ? "danger-button" : "secondary-button"} disabled={!cameraOn} onClick={recording ? stopRecording : startRecording}>{recording ? <Square size={15} /> : <span className="record-dot" />}{recording ? "Stop recording" : "Record"}</button></div>{cameraError && <div className="error-message">{cameraError}</div>}</div>
            <div className="settings-panel"><h3>Capture settings</h3><label>Preview target<select value={quality} onChange={(e) => setQuality(e.target.value)}><option>1080p preview</option><option>720p preview</option><option>4K target (requires supported camera)</option><option>8K target (requires supported camera)</option></select></label><div className="setting-note"><Check size={15} /> Camera access is handled by your browser.</div><div className="setting-note"><Cloud size={15} /> Cloud recording and AI processing are not connected yet.</div><div className="setting-note"><Upload size={15} /> Current recording downloads to this device.</div><p className="footnote">Browser recording uses a supported MediaRecorder codec. Selecting an export target does not change the camera's native resolution.</p></div>
          </div>}

          {section === "My Projects" && <><div className="section-row"><div><h3>All projects</h3><p>{projects.length} projects saved in your cloud library.</p></div><button className="primary-button" onClick={() => setShowCreate(true)}><Plus size={16} /> New project</button></div><ProjectList projects={projects} onDelete={removeProject} /></>}

          {section !== "Overview" && section !== "Live Camera" && section !== "My Projects" && <div className="coming-panel"><div className="coming-icon"><WandSparkles size={28} /></div><div className="eyebrow">WORKSPACE MODULE</div><h2>{section}</h2><p>{descriptions[section]}</p><div className="coming-status"><span className="status-dot" /> Interface foundation planned · Integration pending</div><button className="secondary-button" onClick={() => setSection("Overview")}>Back to overview</button></div>}
        </div>
      </main>

      {showCreate && <div className="modal-backdrop" onClick={() => setShowCreate(false)}><div className="modal" onClick={(e) => e.stopPropagation()}><div className="modal-head"><div><div className="eyebrow">NEW PRODUCTION</div><h2>Create a project</h2></div><button className="icon-button" onClick={() => setShowCreate(false)}><X size={18} /></button></div><label>Project name<input autoFocus value={projectName} onChange={(e) => setProjectName(e.target.value)} placeholder="e.g. The royal palace scene" onKeyDown={(e) => e.key === "Enter" && createProject()} /></label><div className="modal-actions"><button className="secondary-button" onClick={() => setShowCreate(false)}>Cancel</button><button className="primary-button" disabled={!projectName.trim()} onClick={createProject}><Plus size={16} /> Create project</button></div></div></div>}
      <footer className="app-footer">AI VIRTUAL FILM STUDIO <span>·</span> A DIGITAL BUSINESS AI TECHNOLOGIES PRODUCT <span>·</span> EARLY DEVELOPMENT BUILD</footer>
    </div>
  );
}

function Stat({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return <div className="stat-card"><div className="stat-icon">{icon}</div><div><span>{label}</span><b>{value}</b></div></div>;
}
function ProjectList({ projects, onDelete }: { projects: Project[]; onDelete: (id: string) => void }) {
  if (!projects.length) return <div className="coming-panel"><div className="coming-icon"><FolderOpen size={28} /></div><h2>No saved projects yet</h2><p>Create your first film project. It will be stored in your private Firebase cloud library and appear here when you sign in again.</p></div>;
  return <div className="project-list">{projects.map((p) => <div className="project-row" key={p.id}><div className="project-thumb"><Clapperboard size={20} /></div><div className="project-info"><b>{p.name}</b><span>{p.type} · {p.updated}</span></div><span className="project-status">{p.status}</span><button className="icon-button" title="Open project" onClick={() => window.alert(`Project: ${p.name}\nProject editing workspace is the next milestone.`)}><Play size={15} /></button><button className="icon-button" title="Delete project" onClick={() => { if (window.confirm(`Delete “${p.name}”? This cannot be undone.`)) onDelete(p.id); }}><Trash2 size={14} /></button></div>)}</div>;
}


export default function App() {
  return <AuthGate><StudioApp /></AuthGate>;
}
