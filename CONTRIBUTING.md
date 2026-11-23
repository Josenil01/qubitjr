## Contributing
This repository contains QubitJr, a web-based reimagining of ScratchJr.

It has been ported with love from the iPad / Android editions to run entirely
in the browser (Vite + Express + Supabase), as an independent project. It
keeps ScratchJr's core editing model while adding cloud accounts, classroom
tools, and the Qubit Jr character library — see [README.md](README.md) and
[LICENSE](LICENSE) for what's inherited from the original ScratchJr engine
versus QubitJr's own contributions. There is no desktop (Electron) build — an
earlier version of this project shipped one, but it was removed; this is
web-only going forward.

Here are some ways you can contribute to QubitJr:
* Report bugs
  * If you find any bugs in QubitJr, please let us know! Please be as descriptive as possible and include screenshots if possible.
* Work on bugs and make pull requests
  * If you have made a fix for a bug, please make a pull request! Fork this repository, make the code changes. Please provide an explanation of what you have changed, a link to the relevant issue, and how your changes fix the bug. All code that's merged into QubitJr must pass our linter (`npm run lint`). We'll review your changes and hopefully merge them into the project.

* [README](README.md)
* [Issues](https://github.com/Josenil01/QubitJr/issues)

If you're instead looking to contribute to the original, official ScratchJr
app from MIT (not this web port), see [LLK/scratchjr](https://github.com/LLK/scratchjr).
