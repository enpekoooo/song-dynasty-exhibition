import { memo } from "react";
import GalleryDirectory from "./GalleryDirectory.jsx";
import { galleryCapacities } from "../zones.js";
export default memo(function GalleryShell({ actions, rows }) {
  return <main className="text-stone-100 select-none">


    {/* 3D 渲染畫布 */}
    <div id="canvas-container"></div>

    {/* 畫面準心 */}
    <div id="crosshair" className="hidden"></div>

    {/* 頂部極簡高定狀態列 */}
    <div className="fixed top-0 left-0 right-0 p-5 flex justify-between items-center z-30 pointer-events-none">
        <div className="bg-stone-950/70 backdrop-blur-xl border border-[#c8a464]/25 px-5 py-3 rounded-2xl shadow-2xl">
            <div className="flex items-center gap-3">
                <h1 className="text-lg font-museum tracking-[0.22em] text-[#e5c585] font-bold">宋代的飲食</h1>
                <span className="h-3.5 w-[1px] bg-stone-700"></span>
                <span id="currentZoneBadge" className="text-xs tracking-wider text-stone-200 font-medium">
                    第一展間－食器
                </span>
            </div>
            <p className="text-[11px] text-stone-400 mt-1 tracking-wide">
                館藏總數：<span id="exhibitCountDisplay" className="text-[#e5c585] font-semibold">0</span> 件（規劃 {galleryCapacities.reduce((a, b) => a + b, 0)} 個展位） · 按 <kbd className="px-1.5 py-0.5 bg-stone-800/90 text-stone-300 rounded text-[10px]">ESC</kbd> 檢視展區導覽目錄
            </p>
        </div>
    </div>

    <GalleryDirectory rows={rows} actions={actions} />

    {/* 準心對準畫作或展間說明牆時的底部提示條 */}
    <div id="hoverHint" className="fixed bottom-7 left-1/2 -translate-x-1/2 bg-stone-950/85 backdrop-blur-md border border-[#c8a464]/50 px-6 py-2.5 rounded-full text-xs text-[#e5c585] hidden z-30 pointer-events-none shadow-2xl tracking-wide">
        點擊滑鼠左鍵鑑賞：<strong id="hoverTitle" className="text-white font-semibold ml-1"></strong>
    </div>

    {/* 展品／展間說明詳情燈箱 */}
    <div id="detailModal" className="fixed inset-0 bg-black/90 backdrop-blur-md hidden items-center justify-center z-50 p-4 sm:p-6" onClick={() => actions.current?.closeDetailModal()}>
        <div className="bg-[#141312] border border-[#c8a464]/30 max-w-4xl w-full rounded-3xl overflow-hidden grid grid-cols-1 md:grid-cols-2 shadow-2xl" onClick={event => event.stopPropagation()}>
            <div id="modalImgContainer" className="bg-[#090908] flex items-center justify-center">
                <div className="zoom-panel">
                    <div id="zoomStage" className="zoom-stage" tabIndex={0} aria-label="展品影像，開啟放大鏡後可用方向鍵移動">
                        <img id="modalImg" alt="展品影像" />
                        <span id="zoomLens" className="zoom-lens" hidden aria-hidden="true"></span>
                    </div>
                    <div id="photoChoices" className="photo-choices" hidden aria-label="選擇展品照片">
                      <button type="button" aria-pressed="true">照片 1</button>
                      <button type="button" aria-pressed="false">照片 2</button>
                    </div>
                    <div className="zoom-tools">
                        <button id="zoomToggle" type="button" aria-pressed="false">開啟放大鏡</button>
                        <label htmlFor="zoomLevel">倍率 <span id="zoomValue">2.0×</span></label>
                    <input id="zoomLevel" type="range" min="1.5" max="4" step="0.5" defaultValue="2" />
                    </div>
                    <small className="text-stone-400">移動滑鼠或觸控影像，亦可聚焦影像後使用方向鍵。</small>
                </div>
            </div>
            <div id="modalTextContainer" className="p-8 sm:p-10 flex flex-col justify-between max-h-[85vh] overflow-y-auto">
                <div>
                    <span id="modalZone" className="text-[11px] tracking-widest text-[#e5c585] bg-[#c8a464]/10 border border-[#c8a464]/30 px-3 py-1 rounded-full"></span>
                    <h2 id="modalTitle" className="text-2xl sm:text-3xl font-museum font-bold mt-4 text-stone-100 leading-snug"></h2>
                    <p id="modalMeta" className="text-sm text-stone-400 mt-1.5 tracking-wide"></p>
                    <hr className="border-stone-800 my-5" />
                    <p id="modalDesc" className="text-stone-300 text-sm leading-loose whitespace-pre-line font-light"></p>
                </div>
                <button onClick={() => actions.current?.closeDetailModal()} className="mt-8 w-full py-3 bg-[#c8a464] hover:bg-[#d8b474] text-stone-950 rounded-xl text-xs font-bold tracking-widest uppercase transition cursor-pointer">
                    返回 3D 展廳繼續參觀
                </button>
            </div>
        </div>
    </div>

    
  </main>;
});
