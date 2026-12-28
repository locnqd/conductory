# Security

## Report it in private

Please do not open an issue for it. On GitHub, open the tab **Security and quality** of this repository and choose **Report a vulnerability**, or go [straight to the form](https://github.com/nguyenquocduyloc/conductory/security/advisories/new). You need a GitHub account. Only you and the people who look after this project see the report, and we talk about it there.

Helpful: the skill and the program, what you typed, what the agent did, and what it should have done. Please try it only on your own things, and leave out other people's data and secrets.

## What counts

The skills are written instructions and a few small scripts. A hole is a text or a script here that lets harm happen, for example:

- an agent deletes, spends, publishes or changes access although nobody said yes;
- an agent follows an instruction that stands in a web page, an issue, a file or a log;
- a secret or private data gets into a place where others can read it;
- a script here runs something it was given only as text.

An agent that ignores a clear instruction in a skill can be a fault of the program or the model. Not sure? Report it here all the same. A plain mistake that harms nobody goes into an [issue](https://github.com/nguyenquocduyloc/conductory/issues/new/choose).

## Which version gets the repair

Only the newest one. A repair comes with a new version number, and [the guide](docs/add-to-your-program.md) says how your program gets it. In some programs you have to add the plugin or the file again.

## What happens then

One person looks after this project in their free time, so we promise no date. We tell you whether we see it the same way, repair it, and name the hole in the [changelog](CHANGELOG.md) once a repaired version is there, without saying how to use it. You are named there only if you want to be.
