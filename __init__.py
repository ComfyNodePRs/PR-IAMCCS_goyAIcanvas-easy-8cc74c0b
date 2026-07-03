"""Standalone IAMCCS_goyAIcanvas-easy custom node package."""
from __future__ import annotations

from .goya_canvas_easy_node import IAMCCSGoyaCanvasEasyNode
from .iamccs_krea2_redhead import NODE_CLASS_MAPPINGS as _KREA2_NODE_CLASS_MAPPINGS
from .iamccs_krea2_redhead import NODE_DISPLAY_NAME_MAPPINGS as _KREA2_NODE_DISPLAY_NAME_MAPPINGS

NODE_CLASS_MAPPINGS = {
    "IAMCCSGoyaCanvasEasyNode": IAMCCSGoyaCanvasEasyNode,
    "IAMCCS_goyAIcanvas-easy": IAMCCSGoyaCanvasEasyNode,
}
NODE_CLASS_MAPPINGS.update(_KREA2_NODE_CLASS_MAPPINGS)

NODE_DISPLAY_NAME_MAPPINGS = {
    "IAMCCSGoyaCanvasEasyNode": "IAMCCS_goyAIcanvas-easy",
    "IAMCCS_goyAIcanvas-easy": "IAMCCS_goyAIcanvas-easy (legacy compat)",
}
NODE_DISPLAY_NAME_MAPPINGS.update(_KREA2_NODE_DISPLAY_NAME_MAPPINGS)

WEB_DIRECTORY = "web"

__all__ = ["NODE_CLASS_MAPPINGS", "NODE_DISPLAY_NAME_MAPPINGS", "WEB_DIRECTORY"]

print("[IAMCCS_goyAIcanvas-easy] standalone Easy node loaded")

