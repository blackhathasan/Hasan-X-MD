{ }:

let pkgs = import (fetchTarball "https://github.com/NixOS/nixpkgs/archive/e6f23dc08d3624daab7094b701aa3954923c6bbb.tar.gz") { overlays = [ (import (builtins.fetchTarball "https://github.com/railwayapp/nix-npm-overlay/archive/main.tar.gz")) ]; };
in with pkgs;
  let
    APPEND_LIBRARY_PATH = "${lib.makeLibraryPath [ gcc-unwrapped ] }";
    myLibraries = writeText "libraries" ''
      export LD_LIBRARY_PATH="${APPEND_LIBRARY_PATH}:$LD_LIBRARY_PATH"
      
    '';
  in
    buildEnv {
      name = "e6f23dc08d3624daab7094b701aa3954923c6bbb-env";
      paths = [
        (runCommand "e6f23dc08d3624daab7094b701aa3954923c6bbb-env" { } ''
          mkdir -p $out/etc/profile.d
          cp ${myLibraries} $out/etc/profile.d/e6f23dc08d3624daab7094b701aa3954923c6bbb-env.sh
        '')
        nodejs_22 npm-9_x
      ];
    }
