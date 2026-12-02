using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Net;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.RegularExpressions;
using System.Web.Script.Serialization;

public static class SerranoOpenAITransport
{
    // 12 December 2026, 00:00 in Madrid. A verified earlier expiry takes precedence.
    internal const long LastAllowedDeadline = 1797030000000L;
    internal const string Instructions = "Responde con claridad. Usa el idioma del usuario.";
    private const int RequestLimit = 25000; // 4000 input bytes, including JSON escaping overhead.
    private const int ResponseLimit = 65536;
    private const int TimeoutMs = 20000;
    private static readonly UTF8Encoding Utf8 = new UTF8Encoding(false, true);

    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    private struct Credential
    {
        public uint Flags, Type;
        public IntPtr TargetName, Comment;
        public System.Runtime.InteropServices.ComTypes.FILETIME LastWritten;
        public uint CredentialBlobSize;
        public IntPtr CredentialBlob;
        public uint Persist, AttributeCount;
        public IntPtr Attributes, TargetAlias, UserName;
    }

    [DllImport("advapi32.dll", EntryPoint = "CredReadW", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern bool CredRead(string target, uint type, uint flags, out IntPtr cred);
    [DllImport("advapi32.dll", ExactSpelling = true)]
    private static extern void CredFree(IntPtr cred);

    private static string ReadWindowsKey()
    {
        IntPtr pointer;
        if (!CredRead("SerranoIA-OpenAI-Bot", 1, 0, out pointer)) return null;
        try
        {
            var cred = (Credential)Marshal.PtrToStructure(pointer, typeof(Credential));
            if (cred.CredentialBlob == IntPtr.Zero || cred.CredentialBlobSize < 48 ||
                cred.CredentialBlobSize > 2048 || cred.CredentialBlobSize % 2 != 0) return null;
            string key = Marshal.PtrToStringUni(cred.CredentialBlob, (int)cred.CredentialBlobSize / 2).TrimEnd('\0');
            return Regex.IsMatch(key, @"\Ask-[A-Za-z0-9_-]{20,}\z") ? key : null;
        }
        finally { CredFree(pointer); }
    }

    private static long NowMs()
    {
        return (DateTime.UtcNow.Ticks - 621355968000000000L) / TimeSpan.TicksPerMillisecond;
    }

    private static byte[] ReadLimited(Stream stream, int maximum)
    {
        using (var buffer = new MemoryStream())
        {
            var chunk = new byte[4096];
            int count;
            while ((count = stream.Read(chunk, 0, chunk.Length)) > 0)
            {
                if (buffer.Length + count > maximum) throw new InvalidDataException();
                buffer.Write(chunk, 0, count);
            }
            return buffer.ToArray();
        }
    }

    private static JavaScriptSerializer Serializer()
    {
        return new JavaScriptSerializer { MaxJsonLength = ResponseLimit, RecursionLimit = 32 };
    }

    private static byte[] MakePayload(Stream stdin)
    {
        var serializer = Serializer();
        var obj = serializer.DeserializeObject(Utf8.GetString(ReadLimited(stdin, RequestLimit))) as Dictionary<string, object>;
        if (obj == null || obj.Count != 6) throw new InvalidDataException();
        var input = obj["input"] as string;
        var reasoning = obj["reasoning"] as Dictionary<string, object>;
        if (String.IsNullOrWhiteSpace(input) || Utf8.GetByteCount(input) > 4000 ||
            !Object.Equals(obj["model"], "gpt-5-mini") || !Object.Equals(obj["store"], false) ||
            !Object.Equals(obj["max_output_tokens"], 384) || !Object.Equals(obj["instructions"], Instructions) ||
            reasoning == null || reasoning.Count != 1 || !Object.Equals(reasoning["effort"], "minimal"))
            throw new InvalidDataException();

        // Regenerate the wire body so input cannot override fixed fields or add provider tools.
        return Utf8.GetBytes(serializer.Serialize(new {
            model = "gpt-5-mini", input = input.Trim(), store = false, max_output_tokens = 384,
            reasoning = new { effort = "minimal" }, instructions = Instructions
        }));
    }

    internal sealed class TransportFailure : Exception
    {
        internal readonly int Code;
        internal TransportFailure(int code) { Code = code; }
    }

    internal static int MapStatus(int status)
    {
        if (status == 401 || status == 403) return 4;
        return status == 429 ? 6 : 5;
    }

    private static byte[] Send(string key, byte[] payload, long deadline)
    {
        long remaining = deadline - NowMs();
        if (remaining <= 0) throw new TransportFailure(7);
        ServicePointManager.SecurityProtocol = SecurityProtocolType.Tls12;
        var request = (HttpWebRequest)WebRequest.Create("https://api.openai.com/v1/responses");
        request.Method = "POST";
        request.ContentType = "application/json";
        request.AllowAutoRedirect = false;
        request.AllowWriteStreamBuffering = false;
        request.KeepAlive = false;
        request.Timeout = (int)Math.Min(remaining, TimeoutMs);
        request.ReadWriteTimeout = request.Timeout;
        request.Headers[HttpRequestHeader.Authorization] = "Bearer " + key;
        request.ContentLength = payload.Length;
        try
        {
            using (var stream = request.GetRequestStream())
            {
                if (NowMs() >= deadline) throw new TransportFailure(7);
                stream.Write(payload, 0, payload.Length);
            }
            using (var response = (HttpWebResponse)request.GetResponse())
            {
                if (response.StatusCode != HttpStatusCode.OK)
                    throw new TransportFailure(MapStatus((int)response.StatusCode));
                using (var stream = response.GetResponseStream()) return ReadLimited(stream, ResponseLimit);
            }
        }
        catch (WebException e)
        {
            using (var response = e.Response as HttpWebResponse)
                throw new TransportFailure(response == null ? 5 : MapStatus((int)response.StatusCode));
        }
        finally { request.Abort(); }
    }

    // Only the offline test assembly substitutes the clock, credential reader and transport.
    internal static int Run(string[] args, Stream stdin, Stream stdout, Func<string> readKey,
                            Func<long> now, Func<string, byte[], long, byte[]> send)
    {
        try
        {
            if (args.Length == 1 && args[0] == "--check") return readKey() == null ? 3 : 0;
            long deadline;
            if (args.Length != 2 || args[0] != "--send-before" ||
                !Int64.TryParse(args[1], NumberStyles.None, CultureInfo.InvariantCulture, out deadline)) return 2;
            if (deadline > LastAllowedDeadline || deadline <= now()) return 7;

            byte[] payload;
            try { payload = MakePayload(stdin); }
            catch { return 2; }
            if (deadline <= now()) return 7;
            string key = readKey();
            if (key == null) return 3;
            if (deadline <= now()) return 7;
            var result = send(key, payload, deadline);
            if (result == null || result.Length == 0 || result.Length > ResponseLimit) return 5;
            var response = Serializer().DeserializeObject(Utf8.GetString(result)) as Dictionary<string, object>;
            if (response == null || !(response["output"] is object[]) ||
                (!Object.Equals(response["status"], "completed") && !Object.Equals(response["status"], "incomplete"))) return 5;
            stdout.Write(result, 0, result.Length);
            return 0;
        }
        catch (TransportFailure e) { return e.Code; }
        catch { return 5; } // Never include upstream messages, credentials, input or exception details.
    }

    public static int Main(string[] args)
    {
        return Run(args, Console.OpenStandardInput(), Console.OpenStandardOutput(), ReadWindowsKey, NowMs, Send);
    }
}
