using System;
using System.IO;
using UnityEditor;
using UnityEditor.Build.Reporting;
using UnityEngine;

namespace NotFound.EditorTools
{
    /// <summary>
    /// Command-line builds (used by CI):
    ///   Unity -batchmode -quit -projectPath unity -executeMethod NotFound.EditorTools.BuildScript.BuildAndroid
    ///   Unity -batchmode -quit -projectPath unity -executeMethod NotFound.EditorTools.BuildScript.BuildIOS
    /// Optional: -customBuildPath &lt;path&gt; (also what game-ci/unity-builder passes).
    /// </summary>
    public static class BuildScript
    {
        [MenuItem("NotFound/Build/Android APK")]
        public static void BuildAndroid()
        {
            ProjectSetup.Ensure();
            EditorUserBuildSettings.buildAppBundle = false;
            Build(BuildTarget.Android, Arg("-customBuildPath") ?? "Builds/Android/NotFound.apk");
        }

        [MenuItem("NotFound/Build/iOS Xcode Project")]
        public static void BuildIOS()
        {
            ProjectSetup.Ensure();
            Build(BuildTarget.iOS, Arg("-customBuildPath") ?? "Builds/iOS");
        }

        static void Build(BuildTarget target, string path)
        {
            var dir = Path.GetExtension(path).Length > 0 ? Path.GetDirectoryName(path) : path;
            if (!string.IsNullOrEmpty(dir)) Directory.CreateDirectory(dir);

            var report = BuildPipeline.BuildPlayer(new BuildPlayerOptions
            {
                scenes = new[] { ProjectSetup.ScenePath },
                locationPathName = path,
                target = target,
                options = BuildOptions.None,
            });

            var s = report.summary;
            Debug.Log($"[NotFound] Build {s.result}: {s.outputPath} ({s.totalSize} bytes, {s.totalErrors} errors)");
            if (Application.isBatchMode) EditorApplication.Exit(s.result == BuildResult.Succeeded ? 0 : 1);
        }

        static string Arg(string name)
        {
            var args = Environment.GetCommandLineArgs();
            for (int i = 0; i < args.Length - 1; i++)
                if (args[i] == name) return args[i + 1];
            return null;
        }
    }
}
