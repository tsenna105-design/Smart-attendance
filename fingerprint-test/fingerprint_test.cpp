
#include <windows.h>
#include <winbio.h>
#include <sddl.h>
#include <iostream>

#pragma comment(lib, "Winbio.lib")
#pragma comment(lib, "Advapi32.lib")

int main() {
    HANDLE token = NULL;
    DWORD size = 0;

    if (!OpenProcessToken(GetCurrentProcess(), TOKEN_QUERY, &token)) {
        std::cout << "Token error: " << GetLastError() << std::endl;
        return 1;
    }

    GetTokenInformation(token, TokenUser, NULL, 0, &size);

    TOKEN_USER* user = (TOKEN_USER*)new BYTE[size];

    if (!GetTokenInformation(token, TokenUser, user, size, &size)) {
        std::cout << "User information error: "
                  << GetLastError() << std::endl;
        delete[] (BYTE*)user;
        CloseHandle(token);
        return 1;
    }

    WINBIO_IDENTITY identity = {};
    identity.Type = WINBIO_ID_TYPE_WILDCARD;;

    DWORD sidSize = GetLengthSid(user->User.Sid);
    identity.Value.AccountSid.Size = sidSize;

    CopySid(
        sidSize,
        identity.Value.AccountSid.Data,
        user->User.Sid
    );

    LPWSTR sidText = NULL;
    ConvertSidToStringSidW(user->User.Sid, &sidText);

    std::wcout << L"Checking Windows account: "
               << sidText << std::endl;

    LocalFree(sidText);
    delete[] (BYTE*)user;
    CloseHandle(token);

    WINBIO_BIOMETRIC_TYPE factors = 0;

    HRESULT hr = WinBioGetEnrolledFactors(
        &identity,
        &factors
    );

    if (SUCCEEDED(hr)) {
        std::cout << "Enrolled factors: 0x"
                  << std::hex << factors << std::endl;

        if (factors & WINBIO_TYPE_FINGERPRINT) {
            std::cout << "Fingerprint enrollment confirmed!"
                      << std::endl;
        } else {
            std::cout << "No fingerprint enrollment for this account."
                      << std::endl;
        }
    } else {
        std::cout << "Enrollment check failed: 0x"
                  << std::hex << hr << std::endl;
    }

    return 0;
}
